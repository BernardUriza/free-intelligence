// src/agent/transcript.ts
/** A user message, ready to render optimistically the instant the user sends.
* `images` attaches vision input (OG118-IMAGE-UPLOAD-1); empty/absent folds to
* the exact text-only shape every existing consumer produces. */
function makeUserMessage(text, author, images) {
	return {
		role: "user",
		author,
		content: text,
		timestamp: (/* @__PURE__ */ new Date()).toISOString(),
		...images && images.length > 0 ? { images } : {}
	};
}
/**
* Snapshot the turn's glass-box provenance for persistence (B3-FIGLASS-TRACE-
* PERSISTENCE-1). Returns undefined for a plain conversational turn with no
* provenance at all, so those messages fold exactly as before — the trace is
* opt-in, never bloating the simple case. The declared plan is kept even with
* zero settled steps (the act of planning is itself the glass-box signal), and
* the model is kept on its own: a plain answer still knows what produced it.
*/
function snapshotTrace(turn) {
	const hasPlan = turn.plan != null && turn.plan.steps.length > 0;
	const hasTools = turn.steps.length > 0;
	const hasSources = turn.sources.length > 0;
	const model = turn.meta?.model?.trim() || void 0;
	if (!hasPlan && !hasTools && !hasSources && !model) return void 0;
	return {
		...hasPlan ? { plan: turn.plan } : {},
		...hasTools ? { tools: turn.steps } : {},
		...hasSources ? { sources: turn.sources } : {},
		...model ? { model } : {}
	};
}
/**
* Fold a finished turn's answer into an assistant message. The answer text is
* the message content; the agentic provenance (declared plan + per-step
* outcomes, tool calls, evidence) is snapshotted into `trace` so the durable
* transcript re-renders the same glass-box the live turn showed — the "see the
* execution, not just the result" differentiator survives the fold. A turn with
* no provenance at all folds with no `trace`, unchanged.
*
* Model provenance rides the TRACE, not `metadata`: persistence drops metadata
* by design (apps stash secrets there), so a model chip read from it showed on
* the live turn and vanished on reload — a badge that was never once seen after
* a refresh. It is provenance, and provenance persists.
*
* Authorship comes from the turn itself when the backend named a speaker (the
* `author` event — the resolved persona/element); `defaultAuthor` is the agent's
* own identity, used when it did not. Required, so the folded message always
* knows who spoke.
*/
function foldAssistantTurn(turn, defaultAuthor) {
	const trace = snapshotTrace(turn);
	return {
		role: "assistant",
		author: turn.author ?? defaultAuthor,
		content: turn.text,
		timestamp: (/* @__PURE__ */ new Date()).toISOString(),
		...trace ? { trace } : {},
		...turn.reactions.length > 0 ? { reactions: turn.reactions } : {}
	};
}
/** Persisted messages carry no id (sanitize drops it); this is what a reload shows. */
function messageKey(message) {
	return `${message.role}\u0000${message.timestamp ?? ""}\u0000${message.content}`;
}
/**
* Union of two copies of one thread by (role, timestamp, content): every message
* of `target` plus the ones only `source` has, ordered by timestamp (stable for ties).
*
* @returns `target` itself (same reference) when `source` adds nothing.
*/
function mergeConversationMessages(target, source) {
	const known = new Set(target.map(messageKey));
	const missing = source.filter((m) => !known.has(messageKey(m)));
	if (missing.length === 0) return target;
	return [...target, ...missing].map((message, order) => ({
		message,
		order
	})).sort((a, b) => (a.message.timestamp ?? "").localeCompare(b.message.timestamp ?? "") || a.order - b.order).map(({ message }) => message);
}
export { foldAssistantTurn, makeUserMessage, mergeConversationMessages };

//# sourceMappingURL=transcript.js.map