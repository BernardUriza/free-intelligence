"use client";
import { withTouchTarget } from "../shell/touchTarget.js";
import { FI_DOC_CARD_BADGE_CLASS, FI_DOC_CARD_CLASS, FI_DOC_CARD_META_CLASS, FI_DOC_CARD_TITLE_CLASS, FI_DOC_GRID_CLASS, useResourceStyle } from "./resourceStyle.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/resource/DocCard.tsx
function DocCard({ title, meta, badge, onClick, className }) {
	useResourceStyle();
	return /* @__PURE__ */ jsxs("button", {
		type: "button",
		className: withTouchTarget(className ? `${FI_DOC_CARD_CLASS} ${className}` : FI_DOC_CARD_CLASS),
		onClick,
		title,
		children: [
			badge ? /* @__PURE__ */ jsx("span", {
				className: FI_DOC_CARD_BADGE_CLASS,
				children: badge
			}) : null,
			/* @__PURE__ */ jsx("span", {
				className: FI_DOC_CARD_TITLE_CLASS,
				children: title
			}),
			meta != null ? /* @__PURE__ */ jsx("span", {
				className: FI_DOC_CARD_META_CLASS,
				children: meta
			}) : null
		]
	});
}
function DocCardGrid({ children, emptyState, ariaLabel, className }) {
	useResourceStyle();
	const items = children.filter(Boolean);
	if (items.length === 0 && emptyState != null) return /* @__PURE__ */ jsx(Fragment, { children: emptyState });
	return /* @__PURE__ */ jsx("ul", {
		className: className ? `${FI_DOC_GRID_CLASS} ${className}` : FI_DOC_GRID_CLASS,
		"aria-label": ariaLabel,
		children: items.map((child, i) => /* @__PURE__ */ jsx("li", { children: child }, i))
	});
}
export { DocCard, DocCardGrid };

//# sourceMappingURL=DocCard.js.map