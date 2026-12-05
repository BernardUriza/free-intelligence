"use client";
import { memo, useEffect, useRef, useState } from "react";
import { messageStyles } from "./styles.js";
import { useMessageActionsStyle } from "./messageActionsStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/messages/MessageBubble.tsx
/**
* fi-glass · MessageBubble — generic message layout shell.
*
* Reproduces aurity's `<article>` message row EXACTLY, but every app-specific
* region is a slot. The bubble owns ONLY structure + spacing; it knows nothing
* about auth, personas, TTS, reasoning, or model badges.
*
* CONFIGURABILITY (fire test): turn off any region by passing nothing; change
* any region's content by passing your own node. Nothing here needs editing to
* reshape a message.
*
*   header   → avatar + author/meta row     (omit to hide)
*   reasoning→ chain-of-thought block        (omit to hide)
*   children → the message body              (required: e.g. <MessageContent/>)
*   badge    → model/provenance chip          (omit to hide)
*   actions  → hover toolbar (copy, TTS…)     (omit to hide)
*/
/** Broadcast channel for the touch actions-reveal: opening one bubble's actions
* closes every other open bubble (one contextual toolbar at a time). */
const ACTIONS_OPEN_EVENT = "fi-msg-actions-open";
const MessageBubble = memo(function MessageBubble({ role, children, header, reasoning, badge, actions, isLatest = false, className, ariaLabel }) {
	useMessageActionsStyle();
	const { message: styles } = messageStyles;
	const isUser = role === "user";
	const [actionsOpen, setActionsOpen] = useState(false);
	const selfToken = useRef({});
	useEffect(() => {
		if (!actionsOpen) return;
		const onOtherOpen = (e) => {
			if (e.detail !== selfToken.current) setActionsOpen(false);
		};
		document.addEventListener(ACTIONS_OPEN_EVENT, onOtherOpen);
		return () => document.removeEventListener(ACTIONS_OPEN_EVENT, onOtherOpen);
	}, [actionsOpen]);
	const onBubbleClick = (e) => {
		if (!actions) return;
		if (e.target.closest("a, button, input, textarea, [role=\"button\"]")) return;
		const next = !actionsOpen;
		setActionsOpen(next);
		if (next) document.dispatchEvent(new CustomEvent(ACTIONS_OPEN_EVENT, { detail: selfToken.current }));
	};
	return /* @__PURE__ */ jsxs("article", {
		className: `fi-msg-appear ${styles.base} ${styles.borderRadius} ${isUser ? styles.user : styles.assistant} ${className || ""}`,
		role: "article",
		"aria-label": ariaLabel,
		"data-fi-last-message": isLatest || void 0,
		"data-fi-actions-open": actionsOpen || void 0,
		onClick: onBubbleClick,
		children: [
			header && /* @__PURE__ */ jsx("div", {
				className: "flex items-center gap-1.5 mb-0.5",
				children: header
			}),
			reasoning && /* @__PURE__ */ jsx("div", {
				className: "mt-3 mb-3",
				children: reasoning
			}),
			children,
			(badge || actions != null && actions !== false) && /* @__PURE__ */ jsxs("div", {
				className: "fi-msg-footer",
				children: [badge && /* @__PURE__ */ jsx("div", {
					className: "fi-msg-badge",
					children: badge
				}), actions != null && actions !== false && /* @__PURE__ */ jsx("div", {
					className: "fi-msg-actions",
					children: actions
				})]
			})
		]
	});
});
export { MessageBubble };

//# sourceMappingURL=MessageBubble.js.map