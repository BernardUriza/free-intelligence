"use client";
import { withTouchTarget } from "../shell/touchTarget.js";
import { FI_CARD_CLASS, FI_CARD_DESC_CLASS, FI_CARD_GRID_CLASS, FI_CARD_META_CLASS, FI_CARD_TITLE_CLASS, useResourceStyle } from "./resourceStyle.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/resource/ResourceCardGrid.tsx
function ResourceCard({ title, description, meta, href, onClick, className }) {
	useResourceStyle();
	const body = /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx("span", {
			className: FI_CARD_TITLE_CLASS,
			children: title
		}),
		description ? /* @__PURE__ */ jsx("span", {
			className: FI_CARD_DESC_CLASS,
			children: description
		}) : null,
		meta != null ? /* @__PURE__ */ jsx("span", {
			className: FI_CARD_META_CLASS,
			children: meta
		}) : null
	] });
	const classes = withTouchTarget(className ? `${FI_CARD_CLASS} ${className}` : FI_CARD_CLASS);
	if (href) return /* @__PURE__ */ jsx("a", {
		className: classes,
		href,
		onClick,
		children: body
	});
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		className: classes,
		onClick,
		children: body
	});
}
function ResourceCardGrid({ children, emptyState, ariaLabel, className }) {
	useResourceStyle();
	const items = children.filter(Boolean);
	if (items.length === 0 && emptyState != null) return /* @__PURE__ */ jsx(Fragment, { children: emptyState });
	return /* @__PURE__ */ jsx("ul", {
		className: className ? `${FI_CARD_GRID_CLASS} ${className}` : FI_CARD_GRID_CLASS,
		"aria-label": ariaLabel,
		children: items.map((child, i) => /* @__PURE__ */ jsx("li", { children: child }, i))
	});
}
export { ResourceCard, ResourceCardGrid };

//# sourceMappingURL=ResourceCardGrid.js.map