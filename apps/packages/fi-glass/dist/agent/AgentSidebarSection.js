"use client";
import { FI_SECTION_SCROLL_CLASS, FI_SECTION_TITLE_CLASS, FI_SIDEBAR_SECTION_CLASS, useSidebarSectionStyle } from "./sidebarSectionStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/agent/AgentSidebarSection.tsx
function joinClasses(...parts) {
	return parts.filter(Boolean).join(" ");
}
function AgentSidebarSection({ title, children, actionSlot, emptyState, count, headerSlot, variant = "plain", footerSlot, scrollBehavior = "none", maxBlockSize, ariaLabel, className }) {
	useSidebarSectionStyle();
	const titleNode = typeof title === "string" ? /* @__PURE__ */ jsx("span", {
		className: FI_SECTION_TITLE_CLASS,
		children: title
	}) : title;
	const showEmpty = count === 0 && emptyState != null;
	const body = showEmpty ? emptyState : children;
	const scrollStyle = maxBlockSize != null ? { ["--fi-section-scroll-max"]: typeof maxBlockSize === "number" ? `${maxBlockSize}px` : maxBlockSize } : void 0;
	return /* @__PURE__ */ jsxs("section", {
		className: joinClasses(FI_SIDEBAR_SECTION_CLASS, variant === "card" && "fi-sidebar-section--card", className),
		"aria-label": ariaLabel,
		children: [
			headerSlot ?? /* @__PURE__ */ jsxs("div", {
				className: "fi-sidebar-section-head",
				children: [titleNode, actionSlot]
			}),
			scrollBehavior === "content" && !showEmpty ? /* @__PURE__ */ jsx("div", {
				className: FI_SECTION_SCROLL_CLASS,
				style: scrollStyle,
				children: body
			}) : body,
			footerSlot != null && /* @__PURE__ */ jsx("div", {
				className: "fi-sidebar-section-footer",
				children: footerSlot
			})
		]
	});
}
export { AgentSidebarSection };

//# sourceMappingURL=AgentSidebarSection.js.map