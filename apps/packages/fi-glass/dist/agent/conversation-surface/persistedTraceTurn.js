// src/agent/conversation-surface/persistedTraceTurn.ts
function persistedTraceTurn(message) {
	const trace = message.trace;
	if (!trace) return null;
	if (!((trace.plan?.steps.length ?? 0) > 0 || (trace.tools?.length ?? 0) > 0 || (trace.sources?.length ?? 0) > 0)) return null;
	return {
		plan: trace.plan ?? null,
		steps: trace.tools ?? [],
		text: message.content,
		sources: trace.sources ?? [],
		reactions: message.reactions ?? [],
		meta: null,
		author: message.author ?? null,
		heartbeats: 0,
		deferred: false,
		status: "done"
	};
}
export { persistedTraceTurn };

//# sourceMappingURL=persistedTraceTurn.js.map