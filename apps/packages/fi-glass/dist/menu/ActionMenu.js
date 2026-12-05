"use client";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTouchTargetStyle, withTouchTarget } from "../shell/touchTarget.js";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// src/menu/ActionMenu.tsx
/**
* fi-glass · ActionMenu — the framework's ONE menu, extracted from aurity.
*
* aurity is the SSOT of this framework: its chat toolbar has always opened its
* actions ("Adjuntar archivo", "Cambiar idioma", …) from a trigger that portals
* a dropdown to `document.body`, positions it off the trigger's rect and opens it
* UPWARD — because the composer lives at the bottom of the viewport and an
* in-flow menu would be clipped by the composer's `overflow: hidden`.
*
* That anatomy was hand-written inside ChatToolbar, so when og118's composer grew
* its own actions it could not reuse it and grew a second, incompatible menu. The
* duplication is the bug. This is aurity's menu, lifted verbatim into the
* framework so BOTH surfaces render the same thing:
*
*   - aurity's shell toolbar → trigger `⋮`, dressed with its own `chat-dropdown`
*     CSS (the classNames it already used — nothing about it changes).
*   - og118's composer      → trigger `+`, using the built-in styling.
*
* The anatomy (portal, positioning, upward opening, backdrop, dismissal) belongs
* to the framework; the trigger icon and the dress belong to the consumer.
*/
const VIEWPORT_MARGIN_PX = 8;
function ActionMenu({ actions, trigger, triggerLabel, triggerClassName, triggerStyle, disabled = false, menuClassName, itemClassName, dividerClassName, triggerAttribute }) {
	useTouchTargetStyle();
	const [open, setOpen] = useState(false);
	const triggerRef = useRef(null);
	const menuRef = useRef(null);
	const [position, setPosition] = useState({
		top: 0,
		left: 0
	});
	useEffect(() => {
		if (open && triggerRef.current) {
			const rect = triggerRef.current.getBoundingClientRect();
			setPosition({
				top: rect.top - 8,
				left: rect.left
			});
		}
	}, [open]);
	useLayoutEffect(() => {
		if (!open || !menuRef.current) return;
		const { width } = menuRef.current.getBoundingClientRect();
		const maxLeft = window.innerWidth - VIEWPORT_MARGIN_PX - width;
		const left = Math.max(VIEWPORT_MARGIN_PX, Math.min(position.left, maxLeft));
		if (left !== position.left) setPosition((p) => ({
			...p,
			left
		}));
	}, [open, position.left]);
	useEffect(() => {
		if (!open) return;
		const onKey = (e) => {
			if (e.key === "Escape") setOpen(false);
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [open]);
	if (actions.length === 0) return null;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
		ref: triggerRef,
		type: "button",
		onClick: () => setOpen((v) => !v),
		className: triggerClassName,
		style: triggerStyle,
		title: triggerLabel,
		"aria-label": triggerLabel,
		"aria-haspopup": "menu",
		"aria-expanded": open,
		disabled,
		...triggerAttribute ? { [triggerAttribute]: "" } : {},
		children: trigger
	}), open && typeof document !== "undefined" && createPortal(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
		className: "fixed inset-0 z-[9998]",
		onClick: () => setOpen(false),
		"aria-hidden": "true"
	}), /* @__PURE__ */ jsx("div", {
		ref: menuRef,
		role: "menu",
		"data-fi-action-menu": "",
		className: menuClassName,
		style: {
			position: "fixed",
			top: position.top,
			left: position.left,
			transform: "translateY(-100%)",
			maxWidth: `calc(100vw - 16px)`,
			zIndex: 9999,
			...menuClassName ? {} : {
				minWidth: "13rem",
				padding: "0.35rem",
				borderRadius: 12,
				border: "1px solid rgba(255,255,255,0.12)",
				background: "rgba(15,23,42,0.98)",
				boxShadow: "0 12px 32px rgba(0,0,0,0.45)"
			}
		},
		children: actions.map((action) => {
			const item = /* @__PURE__ */ jsxs("button", {
				type: "button",
				role: "menuitem",
				disabled: action.disabled,
				onClick: () => {
					setOpen(false);
					action.onSelect();
				},
				className: withTouchTarget(action.className ?? itemClassName),
				style: action.className ?? itemClassName ? void 0 : {
					display: "flex",
					alignItems: "center",
					justifyContent: "flex-start",
					gap: "0.6rem",
					width: "100%",
					padding: "0.5rem 0.65rem",
					borderRadius: 8,
					border: "none",
					background: "transparent",
					color: action.disabled ? "#64748b" : "#e2e8f0",
					fontSize: "0.875rem",
					textAlign: "left",
					cursor: action.disabled ? "default" : "pointer"
				},
				children: [action.icon, /* @__PURE__ */ jsx("span", { children: action.label })]
			}, action.id);
			const divider = action.dividerBefore ? /* @__PURE__ */ jsx("div", {
				className: dividerClassName,
				style: dividerClassName ? void 0 : {
					height: 1,
					margin: "0.25rem 0",
					background: "rgba(255,255,255,0.08)"
				}
			}) : null;
			return action.wrapperClassName ? /* @__PURE__ */ jsxs("div", {
				className: action.wrapperClassName,
				children: [divider, item]
			}, action.id) : /* @__PURE__ */ jsxs(Fragment, { children: [divider, item] }, action.id);
		})
	})] }), document.body)] });
}
export { ActionMenu };

//# sourceMappingURL=ActionMenu.js.map