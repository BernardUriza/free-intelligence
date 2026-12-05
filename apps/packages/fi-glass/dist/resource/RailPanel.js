"use client";
import { FI_RAIL_PANEL_CLASS, FI_RAIL_PANEL_HEAD_CLASS, FI_RAIL_PANEL_TITLE_CLASS, FI_RAIL_STACK_CLASS, useResourceStyle } from "./resourceStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/resource/RailPanel.tsx
function RailPanel({ title, children, actionSlot, className }) {
	useResourceStyle();
	return /* @__PURE__ */ jsxs("section", {
		className: className ? `${FI_RAIL_PANEL_CLASS} ${className}` : FI_RAIL_PANEL_CLASS,
		children: [/* @__PURE__ */ jsxs("div", {
			className: FI_RAIL_PANEL_HEAD_CLASS,
			children: [typeof title === "string" ? /* @__PURE__ */ jsx("span", {
				className: FI_RAIL_PANEL_TITLE_CLASS,
				children: title
			}) : title, actionSlot]
		}), children]
	});
}
function RailPanelStack({ children, className }) {
	useResourceStyle();
	return /* @__PURE__ */ jsx("div", {
		className: className ? `${FI_RAIL_STACK_CLASS} ${className}` : FI_RAIL_STACK_CLASS,
		children
	});
}
export { RailPanel, RailPanelStack };

//# sourceMappingURL=RailPanel.js.map