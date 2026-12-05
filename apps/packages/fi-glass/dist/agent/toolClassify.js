// src/agent/toolClassify.ts
/** Classify a raw tool name into a visual category (loose substring match, so a
* rename like `scrape_as_markdown` → `scrape_markdown` still resolves). */
function classifyTool(name) {
	const n = name.toLowerCase();
	if (n.includes("search")) return "search";
	if (n.includes("scrape") || n.includes("fetch") || n.includes("unlock")) return "scrape";
	if (n.includes("browser")) return "browser";
	if (n.includes("document") || n.includes("rag")) return "rag";
	if (n === "bash" || n.endsWith("__bash")) return "bash";
	if (n.includes("listmcp") || n.includes("listtool")) return "introspect";
	return "generic";
}
/** Strip the `mcp__<server>__` prefix for display (`scrape_as_markdown`). */
function shortToolName(name) {
	return name.replace(/^mcp__[^_]+__/, "");
}
/** Resolve a tri-state `isError` to a coarse status. null = still in flight. */
function stepStatusKey(isError) {
	if (isError === null) return "pending";
	return isError ? "error" : "done";
}
/** Index of the latest still-open (pending) tool — the one to highlight live. */
function latestOpenToolIndex(steps) {
	return steps.reduce((latest, step, index) => step.isError === null ? index : latest, -1);
}
/** Visual status for one step: only the latest open step reads "active". */
function toolVisualStatus(step, index, latestOpenIndex, live) {
	const raw = stepStatusKey(step.isError);
	if (raw === "error") return "error";
	if (raw === "done") return "done";
	if (!live) return "done";
	return index === latestOpenIndex ? "active" : "sent";
}
export { classifyTool, latestOpenToolIndex, shortToolName, toolVisualStatus };

//# sourceMappingURL=toolClassify.js.map