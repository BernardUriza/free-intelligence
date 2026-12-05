"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { withTouchTarget } from "../shell/touchTarget.js";
import { useAdminKitStyle } from "./adminKitStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/admin-kit/controls.tsx
function AdminButton({ variant = "default", tone, icon: Icon, loading = false, iconOnly = false, className, children, ...rest }) {
	useAdminKitStyle();
	const LeadIcon = loading ? Loader2 : Icon;
	return /* @__PURE__ */ jsxs("button", {
		type: "button",
		...rest,
		className: withTouchTarget(className ? `fi-admin-btn ${className}` : "fi-admin-btn"),
		"data-variant": variant,
		"data-tone": tone,
		"data-icon-only": iconOnly ? "" : void 0,
		children: [LeadIcon ? /* @__PURE__ */ jsx(LeadIcon, {
			size: 16,
			"aria-hidden": "true",
			className: loading ? "fi-admin-spin" : void 0
		}) : null, children]
	});
}
function AdminAlert({ children, action }) {
	useAdminKitStyle();
	return /* @__PURE__ */ jsxs("div", {
		className: "fi-admin-alert",
		role: "alert",
		children: [
			/* @__PURE__ */ jsx(AlertCircle, {
				size: 18,
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ jsx("span", { children }),
			action
		]
	});
}
const openSheets = [];
const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex=\"-1\"])";
function trapTab(e) {
	if (e.key !== "Tab" || e.target.closest("[role=\"dialog\"]") !== e.currentTarget) return;
	const items = [...e.currentTarget.querySelectorAll(FOCUSABLE)];
	const first = items[0];
	const last = items.at(-1);
	if (!first || !last) {
		e.preventDefault();
		return;
	}
	const active = document.activeElement;
	if (e.shiftKey && (active === first || active === e.currentTarget)) {
		e.preventDefault();
		last.focus();
	} else if (!e.shiftKey && active === last) {
		e.preventDefault();
		first.focus();
	}
}
function AdminSheet({ onDismiss, labelledBy, placement = "center", className, header, footer, bodyRef, children }) {
	useAdminKitStyle();
	const dismiss = useEffectEvent(onDismiss);
	const dialogRef = useRef(null);
	useEffect(() => {
		const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		const dialog = dialogRef.current;
		if (dialog && !dialog.contains(document.activeElement)) dialog.focus();
		return () => {
			if (opener?.isConnected) opener.focus();
		};
	}, []);
	useEffect(() => {
		const token = Symbol("admin-sheet");
		openSheets.push(token);
		const onKey = (e) => {
			if (e.key === "Escape" && openSheets.at(-1) === token) dismiss();
		};
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("keydown", onKey);
			openSheets.splice(openSheets.indexOf(token), 1);
		};
	}, []);
	return /* @__PURE__ */ jsxs("div", {
		className: className ? `fi-admin-overlay ${className}` : "fi-admin-overlay",
		"data-placement": placement,
		children: [/* @__PURE__ */ jsx("div", {
			className: "fi-admin-backdrop",
			onClick: onDismiss,
			"aria-hidden": "true"
		}), /* @__PURE__ */ jsxs("div", {
			ref: dialogRef,
			className: "fi-admin-sheet",
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": labelledBy,
			tabIndex: -1,
			onKeyDown: trapTab,
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "fi-admin-sheet-head",
					children: header
				}),
				/* @__PURE__ */ jsx("div", {
					className: "fi-admin-sheet-body",
					ref: bodyRef,
					children
				}),
				footer ? /* @__PURE__ */ jsx("div", {
					className: "fi-admin-sheet-foot",
					children: footer
				}) : null
			]
		})]
	});
}
export { AdminAlert, AdminButton, AdminSheet };

//# sourceMappingURL=controls.js.map