"use client";
import { FI_LIST_CLASS, FI_LIST_HEAD_CLASS, FI_LIST_ITEMS_CLASS, FI_LIST_ROW_CLASS, FI_LIST_ROW_META_CLASS, FI_LIST_ROW_TITLE_CLASS, useResourceStyle } from "./resourceStyle.js";
import { withTouchTarget } from "../shell/touchTarget.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/resource/ResourceListSection.tsx
function ResourceListSection({ title, actionSlot, children, ariaLabel, className }) {
	useResourceStyle();
	return /* @__PURE__ */ jsxs("section", {
		className: className ? `${FI_LIST_CLASS} ${className}` : FI_LIST_CLASS,
		"aria-label": ariaLabel,
		children: [/* @__PURE__ */ jsxs("div", {
			className: FI_LIST_HEAD_CLASS,
			children: [typeof title === "string" ? /* @__PURE__ */ jsx("h2", { children: title }) : title, actionSlot]
		}), children]
	});
}
function ResourceListItems({ children, className }) {
	useResourceStyle();
	return /* @__PURE__ */ jsx("ul", {
		className: className ? `${FI_LIST_ITEMS_CLASS} ${className}` : FI_LIST_ITEMS_CLASS,
		children
	});
}
function ResourceListRow({ title, meta, onSelect, className }) {
	useResourceStyle();
	return /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("button", {
		type: "button",
		className: withTouchTarget(className ? `${FI_LIST_ROW_CLASS} ${className}` : FI_LIST_ROW_CLASS),
		onClick: onSelect,
		children: [/* @__PURE__ */ jsx("span", {
			className: FI_LIST_ROW_TITLE_CLASS,
			children: title
		}), meta ? /* @__PURE__ */ jsx("span", {
			className: FI_LIST_ROW_META_CLASS,
			children: meta
		}) : null]
	}) });
}
export { ResourceListItems, ResourceListRow, ResourceListSection };

//# sourceMappingURL=ResourceListSection.js.map