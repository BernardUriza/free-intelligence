"use client";
import { Fragment, useInsertionEffect } from "react";
import { ensureTouchTargetStyle, withTouchTarget } from "../shell/touchTarget.js";
import { FI_BREADCRUMB_CLASS, useResourceStyle } from "./resourceStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/resource/WorkspaceBreadcrumb.tsx
/**
* fi-glass · the trail back out of a workspace detail.
*
* `AgentWorkspaceShell` has no header slot to hang this on — checked before
* writing it (Art. 6) — so it is a primitive rather than a shell prop.
*
* A `<nav>` with an accessible name, and the last crumb marked
* `aria-current="page"`: that is what tells a screen reader which one is where
* you already are, instead of announcing every crumb as an equal link.
*/
function WorkspaceBreadcrumb({ crumbs, separator = "/", ariaLabel, className }) {
	useResourceStyle();
	useInsertionEffect(() => ensureTouchTargetStyle(), []);
	return /* @__PURE__ */ jsx("nav", {
		className: className ? `${FI_BREADCRUMB_CLASS} ${className}` : FI_BREADCRUMB_CLASS,
		"aria-label": ariaLabel,
		children: crumbs.map((crumb, i) => {
			const last = i === crumbs.length - 1;
			return /* @__PURE__ */ jsxs(Fragment, { children: [i > 0 && /* @__PURE__ */ jsx("span", {
				"aria-hidden": "true",
				children: separator
			}), crumb.href ? /* @__PURE__ */ jsx("a", {
				className: withTouchTarget(),
				href: crumb.href,
				onClick: crumb.onClick,
				"aria-current": last ? "page" : void 0,
				children: crumb.label
			}) : crumb.onClick ? /* @__PURE__ */ jsx("button", {
				type: "button",
				className: withTouchTarget(),
				onClick: crumb.onClick,
				"aria-current": last ? "page" : void 0,
				children: crumb.label
			}) : /* @__PURE__ */ jsx("span", {
				"aria-current": last ? "page" : void 0,
				children: crumb.label
			})] }, i);
		})
	});
}
export { WorkspaceBreadcrumb };

//# sourceMappingURL=WorkspaceBreadcrumb.js.map