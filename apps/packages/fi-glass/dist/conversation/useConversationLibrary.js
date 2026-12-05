"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CONVERSATION_SCHEMA_VERSION, applyConversationMetadataPatch, conversationArchivePatch, conversationPinPatch, conversationRenamePatch, deriveConversationPreview, resolveConversationTitle, sanitizeConversationMessage } from "@free-intelligence/core";
import { mergeConversationRecords } from "./migrateConversationLibrary.js";
import { useLatestRef } from "../shell/useLatestRef.js";
// src/conversation/useConversationLibrary.ts
/**
* useConversationLibrary — the reusable multi-conversation manager (DD-002B1.2).
*
* Wraps any ConversationLibrary (e.g. IndexedDBConversationLibrary) into the
* state a sidebar needs: the list of summaries, the active conversation's id +
* messages, and the lifecycle (new / switch / delete / persist). It owns the
* conversation identity; the active id is what a consumer (og118) will reuse as
* the backend session_id so the local transcript and the server thread share one
* identity.
*
* It does NOT render anything and takes no transport/agent dependency — the app
* composes it with `useAgentConversation` (live thread) and builds the sidebar
* UI itself. Keeping the manager here (not in the consumer) is the framework-first
* answer to DD-002: every future shell inherits conversation persistence.
*
* Privacy: every persisted record is built through core helpers
* (`sanitizeConversationMessage` + title/preview derivation), so only
* role/content/timestamp reach storage — never tokens, metadata, tool payloads
* or glass-box state.
*/
const ARCHIVE_BATCH_CONCURRENCY = 4;
const randomId = () => crypto.randomUUID();
const isoNow = () => (/* @__PURE__ */ new Date()).toISOString();
function useConversationLibrary(library, options = {}) {
	const idFactory = options.idFactory ?? randomId;
	const nowFn = options.now ?? isoNow;
	const { projectId } = options;
	const routed = options.initialActiveId !== void 0;
	const [ready, setReady] = useState(false);
	const [conversations, setConversations] = useState([]);
	const [activeId, setActiveId] = useState(() => routed ? options.initialActiveId ?? idFactory() : null);
	const [activeMessages, setActiveMessages] = useState([]);
	const [activeRecord, setActiveRecord] = useState(null);
	const activeIdRef = useRef(activeId);
	activeIdRef.current = activeId;
	const activeRecordRef = useRef(activeRecord);
	activeRecordRef.current = activeRecord;
	const claimedId = useRef(null);
	const [loadAttempt, setLoadAttempt] = useState(0);
	const [actionError, setActionError] = useState(null);
	const failedRun = useRef(null);
	const guard = useCallback(async function guarded(action, conversationId, run) {
		try {
			await run();
			setActionError((prev) => prev?.action === action && prev.conversationId === conversationId ? null : prev);
		} catch (cause) {
			failedRun.current = () => guarded(action, conversationId, run);
			setActionError({
				action,
				conversationId,
				message: cause instanceof Error && cause.message ? cause.message : String(cause),
				cause
			});
			throw cause;
		}
	}, []);
	const retryAction = useCallback(() => {
		const again = failedRun.current;
		if (!again) return;
		failedRun.current = null;
		setActionError(null);
		again().catch(() => {});
	}, []);
	const dismissActionError = useCallback(() => {
		failedRun.current = null;
		setActionError(null);
	}, []);
	const refresh = useCallback(async () => {
		setConversations(await library.list());
	}, [library]);
	const hydrateInputs = useLatestRef({
		idFactory,
		routed
	});
	useEffect(() => {
		let cancelled = false;
		const { idFactory, routed } = hydrateInputs.current;
		const isCurrent = (id) => !cancelled && activeIdRef.current === id;
		const adopt = (id, record) => {
			setActiveId(id);
			setActiveMessages(record?.messages ?? []);
			setActiveRecord(record);
		};
		(async () => {
			const current = activeIdRef.current;
			try {
				const list = await library.list();
				if (cancelled) return;
				setConversations(list);
				const previous = activeRecordRef.current;
				if (current && list.some((summary) => summary.id === current)) {
					const stored = await library.get(current);
					if (!isCurrent(current) || !stored) return;
					const carried = previous?.id === current ? mergeConversationRecords(stored, previous) : stored;
					if (carried !== stored) await library.put(carried);
					if (isCurrent(current)) adopt(current, carried);
					return;
				}
				if (current && claimedId.current === current) {
					if (previous?.id === current) await library.put(previous);
					return;
				}
				if (routed) {
					if (isCurrent(current) && current === null) adopt(idFactory(), null);
					return;
				}
				const recent = list.find((summary) => !summary.archivedAt);
				if (recent) {
					const record = await library.get(recent.id);
					if (isCurrent(current)) adopt(recent.id, record ?? null);
				} else if (isCurrent(current) && (current === null || previous !== null)) adopt(idFactory(), null);
			} catch (cause) {
				if (cancelled) return;
				failedRun.current = async () => setLoadAttempt((n) => n + 1);
				setActionError({
					action: "load",
					conversationId: current ?? "",
					message: cause instanceof Error && cause.message ? cause.message : String(cause),
					cause
				});
				if (activeIdRef.current === null) adopt(idFactory(), null);
			} finally {
				if (!cancelled) setReady(true);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [
		library,
		loadAttempt,
		hydrateInputs
	]);
	const claimActive = useCallback((conversationId) => {
		claimedId.current = conversationId ?? activeIdRef.current;
	}, []);
	const newConversation = useCallback(() => {
		setActiveId(idFactory());
		setActiveMessages([]);
		setActiveRecord(null);
	}, [idFactory]);
	const switchConversation = useCallback(async (id) => {
		const record = await library.get(id);
		if (!record) {
			await refresh();
			throw new Error(`useConversationLibrary: conversation "${id}" not found`);
		}
		setActiveId(id);
		setActiveMessages(record.messages);
		setActiveRecord(record);
	}, [library, refresh]);
	const reloadActive = useCallback(async () => {
		const id = activeId;
		if (!id) return;
		const record = await library.get(id);
		if (activeIdRef.current !== id) return;
		if (!record) {
			if (!activeRecord) return;
			await refresh();
			throw new Error(`useConversationLibrary: conversation "${id}" not found`);
		}
		if (record.updatedAt === activeRecord?.updatedAt) return;
		setActiveRecord(record);
		setActiveMessages(record.messages);
		await refresh();
	}, [
		library,
		activeId,
		activeRecord,
		refresh
	]);
	const persist = useCallback(async (messages, conversationId) => {
		if (messages.length === 0) return;
		const id = conversationId ?? activeIdRef.current ?? idFactory();
		const now = nowFn();
		const held = activeRecordRef.current;
		const prevForTitle = held?.id === id ? held : id === activeIdRef.current ? void 0 : await library.get(id) ?? void 0;
		const createdAt = prevForTitle ? prevForTitle.createdAt : now;
		const clean = messages.map(sanitizeConversationMessage);
		const bornIn = prevForTitle ? prevForTitle.projectId : projectId;
		const record = {
			id,
			title: resolveConversationTitle(clean, prevForTitle),
			titleCustom: prevForTitle?.titleCustom,
			createdAt,
			updatedAt: now,
			messages: clean,
			preview: deriveConversationPreview(clean),
			...prevForTitle?.pinnedAt ? { pinnedAt: prevForTitle.pinnedAt } : {},
			...prevForTitle?.archivedAt ? { archivedAt: prevForTitle.archivedAt } : {},
			...bornIn ? { projectId: bornIn } : {},
			schemaVersion: CONVERSATION_SCHEMA_VERSION
		};
		await library.put(record);
		if (activeIdRef.current === id || activeIdRef.current === null) {
			setActiveId(id);
			setActiveMessages(record.messages);
			setActiveRecord(record);
		}
		await refresh();
	}, [
		idFactory,
		nowFn,
		library,
		refresh,
		projectId
	]);
	const deleteConversation = useCallback(async (id) => {
		await library.delete(id);
		const list = await library.list();
		setConversations(list);
		if (id !== activeId) return;
		const next = list[0];
		if (next) {
			const record = await library.get(next.id);
			setActiveId(next.id);
			setActiveMessages(record?.messages ?? []);
			setActiveRecord(record ?? null);
		} else {
			setActiveId(idFactory());
			setActiveMessages([]);
			setActiveRecord(null);
		}
	}, [
		library,
		activeId,
		idFactory
	]);
	const mutateMetadata = useCallback(async (id, patchOf) => {
		const record = await library.get(id);
		if (!record) {
			await refresh();
			throw new Error(`useConversationLibrary: conversation "${id}" not found`);
		}
		const patch = patchOf(record);
		let next;
		if (library.patch) {
			next = await library.patch(id, patch);
			if (!next) {
				await refresh();
				throw new Error(`useConversationLibrary: conversation "${id}" not found`);
			}
		} else {
			next = applyConversationMetadataPatch(record, patch);
			await library.put(next);
		}
		if (id === activeId) {
			setActiveRecord(next);
			setActiveMessages(next.messages);
		}
		await refresh();
	}, [
		library,
		activeId,
		refresh
	]);
	const renameConversation = useCallback(async (id, title) => mutateMetadata(id, (record) => conversationRenamePatch(record, title, nowFn())), [mutateMetadata, nowFn]);
	const pinConversation = useCallback(async (id, pinned) => mutateMetadata(id, () => conversationPinPatch(pinned, nowFn())), [mutateMetadata, nowFn]);
	const archiveConversation = useCallback(async (id, archived) => mutateMetadata(id, () => conversationArchivePatch(archived, nowFn())), [mutateMetadata, nowFn]);
	const archiveConversations = useCallback(async (ids) => {
		const pending = [...new Set(ids)];
		const failed = [];
		const archiveOne = async (id) => {
			const patch = conversationArchivePatch(true, nowFn());
			try {
				if (library.patch) {
					if (!await library.patch(id, patch)) failed.push(id);
					return;
				}
				const record = await library.get(id);
				if (!record) {
					failed.push(id);
					return;
				}
				await library.put(applyConversationMetadataPatch(record, patch));
			} catch {
				failed.push(id);
			}
		};
		for (let i = 0; i < pending.length; i += ARCHIVE_BATCH_CONCURRENCY) await Promise.all(pending.slice(i, i + ARCHIVE_BATCH_CONCURRENCY).map(archiveOne));
		const active = activeIdRef.current;
		if (active && pending.includes(active) && !failed.includes(active)) {
			const record = await library.get(active).catch(() => null);
			if (record && activeIdRef.current === active) {
				setActiveRecord(record);
				setActiveMessages(record.messages);
			}
		}
		await refresh().catch(() => void 0);
		return failed;
	}, [
		library,
		nowFn,
		refresh
	]);
	return {
		ready,
		conversations,
		activeId,
		activeMessages,
		activeRecord,
		newConversation,
		switchConversation: useCallback((id) => guard("switch", id, () => switchConversation(id)), [guard, switchConversation]),
		deleteConversation: useCallback((id) => guard("delete", id, () => deleteConversation(id)), [guard, deleteConversation]),
		renameConversation: useCallback((id, title) => guard("rename", id, () => renameConversation(id, title)), [guard, renameConversation]),
		pinConversation: useCallback((id, pinned) => guard("pin", id, () => pinConversation(id, pinned)), [guard, pinConversation]),
		archiveConversation: useCallback((id, archived) => guard("archive", id, () => archiveConversation(id, archived)), [guard, archiveConversation]),
		archiveConversations,
		persist,
		claimActive,
		refresh,
		reloadActive,
		actionError,
		retryAction,
		dismissActionError
	};
}
export { useConversationLibrary };

//# sourceMappingURL=useConversationLibrary.js.map