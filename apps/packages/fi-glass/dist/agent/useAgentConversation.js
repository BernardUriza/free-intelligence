"use client";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { applyConversationEvent, foldAssistantTurn, initialConversationState } from "@free-intelligence/core";
import { useLatestRef } from "../shell/useLatestRef.js";
// src/agent/useAgentConversation.ts
/**
* useAgentConversation — turn an AgentHook (one live glass-box turn) into a
* visible conversation thread. The reusable answer to DD-002: the consumer
* (og118) was keeping its own transcript; that primitive belongs here so every
* fi-glass shell inherits it.
*
* The transport hook (the app's AgentHook) owns ONE live turn. This layer only
* observes that turn's lifecycle: it pushes the user message optimistically on
* send, and when the turn stops streaming it folds the answer into the thread
* (or reverts the optimistic message if the turn failed). No transport, no
* endpoint, no token, no branding here — those stay in the app.
*
* DD-002B1.2 adds OPTIONAL persistence hooks (all backward-compatible — calling
* `useAgentConversation(agent)` with no options behaves exactly as before):
*  - `initialMessages` seeds the thread (rehydrate a stored conversation);
*  - `conversationId` identifies the active conversation — when it CHANGES the
*    thread re-hydrates to `initialMessages` and the live turn resets;
*  - `onMessagesChange` fires on real activity (send / fold) so a manager can
*    persist — it is intentionally NOT called during the initial seed or a
*    switch, so loading a conversation never clobbers it with an empty echo.
*
* B3-FIGLASS-8 adds the TURN-FAILURE-RECOVERY contract (the staging audit found
* a hung stream left the UI in "thinking…" forever AND persisted the optimistic
* user message as if it were durable conversation truth):
*  - an idle watchdog (`turnTimeoutMs`, injectable/testable) declares the turn
*    failed when nothing changes for that long — a hung transport no longer
*    pins the UI streaming forever;
*  - a failed turn (timeout OR an `error` status from the transport) reverts the
*    optimistic user message, surfaces a recoverable `turnError`, and lets the
*    user `retry()` (re-send the same text) or `dismissError()`;
*  - persistence is CONFIRMED-ONLY: the optimistic push is never persisted on
*    its own, so a failed/hung turn never becomes a durable lone user message.
*    `onMessagesChange` fires when a turn folds (user + assistant together) or
*    when a revert returns the thread to its pre-send state.
*
* FIGLASS-CONTROLLED adds an OPTIONAL CONTROLLED / external-transcript mode
* (surfaced by the Activist OS canary: a governed multi-agent WORKFLOW where one
* `send` produces 8+ agent-handoff messages, not 1 assistant turn). The default
* UNCONTROLLED mode folds exactly one assistant message per send, which collapses
* an 8-message workflow into a single bubble. When the consumer passes
* `externalMessages`, IT owns the visible thread (it maps its own transport into
* a transcript) and this hook stops owning it:
*  - `conversation.messages` returns `externalMessages` verbatim — no internal
*    array, no optimistic push, no fold;
*  - `send(text)` still drives the turn via `agent.send(text)` but does NOT push
*    an optimistic user message and does NOT fold the finished turn (the
*    consumer's `externalMessages` already reflects truth);
*  - `turn` / `isStreaming` / `turnError` / `retry` / `dismissError` /
*    `newConversation` still work — the idle watchdog and the transport-error
*    recovery stay live so a hung/failed workflow is recoverable; the
*    optimistic-revert in the failure paths is simply a no-op (there is nothing
*    to revert), and the fold-on-success is skipped;
*  - the internal-thread persistence machinery (`initialMessages`,
*    `conversationId`, `onMessagesChange`) is bypassed — the consumer owns
*    persistence. `initialMessages` and `externalMessages` are mutually
*    exclusive: if both are passed, `externalMessages` wins (controlled mode).
*  - FULLY BACKWARD COMPATIBLE: with `externalMessages` undefined, behavior is
*    byte-identical to the uncontrolled mode above. Existing consumers (og118,
*    insult_ai, aurity) are untouched.
*/
/** The speaker on the user's side when the app names no other. */
const DEFAULT_USER_AUTHOR = {
	id: "user",
	name: "Tú",
	symbol: "Tú"
};
/** Default copy when the persist rejection carries no usable message. */
const DEFAULT_PERSIST_ERROR = "No se pudo guardar esta conversación. Sigue en pantalla, pero podrías perderla al recargar.";
/** Default idle watchdog: a turn with no state change for this long is hung. */
const DEFAULT_TURN_TIMEOUT_MS = 6e4;
/** Same visible thread by (role, content, timestamp) — cheaper than a deep equal, and what a reload would show. */
function sameThread(a, b) {
	if (a.length !== b.length) return false;
	return a.every((m, i) => {
		const o = b[i];
		return o !== void 0 && m.role === o.role && m.content === o.content && m.timestamp === o.timestamp;
	});
}
function useAgentConversation(agent, options) {
	const { author, userAuthor = DEFAULT_USER_AUTHOR, externalMessages, conversationId, initialMessages, seedVersion, onMessagesChange, onTurnStart, turnTimeoutMs = DEFAULT_TURN_TIMEOUT_MS, isAppHandledError } = options;
	const controlled = externalMessages !== void 0;
	const [convo, dispatch] = useReducer(applyConversationEvent, void 0, () => initialConversationState(initialMessages ?? []));
	const convoRef = useLatestRef(convo);
	const messages = convo.messages;
	const turnError = convo.failure;
	const turnNotice = convo.notice;
	const timedOut = convo.timedOut;
	const controlledRef = useLatestRef(controlled);
	const stoppedRef = useRef(false);
	const authorRef = useLatestRef(author);
	const userAuthorRef = useLatestRef(userAuthor);
	const onMessagesChangeRef = useLatestRef(onMessagesChange);
	const onTurnStartRef = useLatestRef(onTurnStart);
	const [persistError, setPersistError] = useState(null);
	const unsaved = useRef(null);
	const runPersist = useCallback(async (thread, conversationId) => {
		if (!onMessagesChangeRef.current) return;
		try {
			await onMessagesChangeRef.current(thread, conversationId);
			unsaved.current = null;
			setPersistError(null);
		} catch (cause) {
			unsaved.current = {
				thread,
				conversationId
			};
			setPersistError({
				message: cause instanceof Error && cause.message ? cause.message : DEFAULT_PERSIST_ERROR,
				cause
			});
		}
	}, [onMessagesChangeRef]);
	const retryPersist = useCallback(() => {
		const failed = unsaved.current;
		if (!failed) return;
		setPersistError(null);
		runPersist(failed.thread, failed.conversationId);
	}, [runPersist]);
	const dismissPersistError = useCallback(() => setPersistError(null), []);
	const clearUnsent = useCallback(() => dispatch({ type: "clear_unsent" }), []);
	const messagesRef = useLatestRef(externalMessages ?? messages);
	const agentRef = useLatestRef(agent);
	const appHandledRef = useLatestRef(isAppHandledError);
	const initialRef = useLatestRef(initialMessages);
	const mounted = useRef(false);
	const hydratedFor = useRef(conversationId);
	const awaitResolver = useRef(null);
	const abandonAwaited = useCallback((reason) => {
		const r = awaitResolver.current;
		awaitResolver.current = null;
		r?.reject(new Error(reason));
	}, []);
	const send = useCallback((text, images) => {
		const t = text.trim();
		const imgs = images && images.length > 0 ? images : void 0;
		if (!t && !imgs || agent.isStreaming) return false;
		dispatch({
			type: "send",
			text: t,
			images: imgs,
			author: userAuthorRef.current,
			controlled
		});
		onTurnStartRef.current?.(hydratedFor.current ?? void 0);
		agent.send(t, {
			history: messagesRef.current,
			...imgs ? { images: imgs } : {}
		});
		return true;
	}, [
		agent,
		controlled,
		messagesRef,
		onTurnStartRef,
		userAuthorRef
	]);
	const sendAndAwait = useCallback((text) => {
		const t = text.trim();
		if (!t) return Promise.resolve("");
		if (agent.isStreaming) return Promise.reject(/* @__PURE__ */ new Error("a turn is already streaming"));
		return new Promise((resolve, reject) => {
			abandonAwaited("superseded by a newer turn");
			awaitResolver.current = {
				resolve,
				reject
			};
			if (!send(t)) abandonAwaited("the turn could not be sent");
		});
	}, [
		agent.isStreaming,
		send,
		abandonAwaited
	]);
	const stop = useCallback(() => {
		if (!agentRef.current.isStreaming) return;
		stoppedRef.current = true;
		agentRef.current.abort?.();
	}, [agentRef]);
	const retry = useCallback(() => {
		const last = convoRef.current.lastSent;
		if (last) send(last.text, last.images);
	}, [convoRef, send]);
	const dismissError = useCallback(() => dispatch({ type: "dismiss_failure" }), []);
	const dismissNotice = useCallback(() => dispatch({ type: "dismiss_notice" }), []);
	useEffect(() => {
		if (agent.isStreaming || !convoRef.current.pending) return;
		if (agent.turn.status === "error") {
			const r = awaitResolver.current;
			awaitResolver.current = null;
			r?.reject(new Error(agent.turn.errorMessage || "turn failed"));
			dispatch({
				type: "turn_failed",
				message: agent.turn.errorMessage,
				controlled: controlledRef.current,
				appHandled: appHandledRef.current?.(agent.turn)
			});
			return;
		}
		const finalText = agent.turn.text || "";
		dispatch({
			type: "turn_settled",
			turn: agent.turn,
			author: authorRef.current,
			controlled: controlledRef.current,
			stopped: stoppedRef.current
		});
		stoppedRef.current = false;
		const resolver = awaitResolver.current;
		awaitResolver.current = null;
		resolver?.resolve(finalText);
	}, [
		agent.isStreaming,
		agent.turn,
		appHandledRef,
		authorRef,
		controlledRef,
		convoRef
	]);
	useEffect(() => {
		if (turnTimeoutMs <= 0) return;
		if (!agent.isStreaming || !convoRef.current.pending || timedOut) return;
		const timer = setTimeout(() => {
			agentRef.current.abort?.();
			const r = awaitResolver.current;
			awaitResolver.current = null;
			r?.reject(/* @__PURE__ */ new Error("turn timed out"));
			dispatch({
				type: "turn_timeout",
				controlled: controlledRef.current
			});
		}, turnTimeoutMs);
		return () => clearTimeout(timer);
	}, [
		agent.isStreaming,
		agent.turn,
		agentRef,
		controlledRef,
		convoRef,
		timedOut,
		turnTimeoutMs
	]);
	useEffect(() => {
		if (!mounted.current) {
			mounted.current = true;
			return;
		}
		if (controlledRef.current) return;
		const origin = hydratedFor.current;
		const switched = origin !== conversationId;
		hydratedFor.current = conversationId;
		const seed = initialRef.current ?? [];
		if (!switched) {
			if (convoRef.current.pending) {
				dispatch({
					type: "merge_seed",
					messages: seed
				});
				return;
			}
			if (sameThread(seed, convoRef.current.messages)) return;
		}
		if (convoRef.current.pending) {
			const live = agentRef.current.turn;
			const thread = live.text !== "" || live.reactions.length > 0 ? [...convoRef.current.messages, foldAssistantTurn(live, authorRef.current)] : convoRef.current.messages;
			agentRef.current.abort?.();
			abandonAwaited("the conversation changed before the turn finished");
			runPersist(thread, origin ?? void 0);
		}
		dispatch({
			type: "hydrate",
			messages: seed
		});
		if (switched) agentRef.current.reset?.();
	}, [
		conversationId,
		seedVersion,
		abandonAwaited,
		agentRef,
		authorRef,
		controlledRef,
		convoRef,
		initialRef,
		runPersist
	]);
	useEffect(() => {
		if (controlledRef.current) return;
		if (convoRef.current.skipPersist) {
			dispatch({ type: "persist_skip_consumed" });
			return;
		}
		runPersist(messages, hydratedFor.current ?? void 0);
	}, [
		messages,
		controlledRef,
		convoRef,
		runPersist
	]);
	const newConversation = useCallback(() => {
		abandonAwaited("a new conversation was started");
		dispatch({
			type: "hydrate",
			messages: []
		});
		agent.reset?.();
	}, [agent, abandonAwaited]);
	return {
		messages: externalMessages ?? messages,
		turn: agent.turn,
		author,
		isStreaming: agent.isStreaming && !timedOut,
		canSend: !agent.isStreaming,
		turnError,
		turnNotice,
		dismissNotice,
		persistError,
		retryPersist,
		dismissPersistError,
		unsentText: convo.unsent.text,
		unsentImages: convo.unsent.images,
		clearUnsent,
		send,
		sendAndAwait,
		stop: agent.abort ? stop : void 0,
		retry,
		dismissError,
		newConversation
	};
}
export { DEFAULT_TURN_TIMEOUT_MS, DEFAULT_USER_AUTHOR, useAgentConversation };

//# sourceMappingURL=useAgentConversation.js.map