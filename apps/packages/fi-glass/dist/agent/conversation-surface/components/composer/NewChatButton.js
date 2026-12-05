"use client";
import { jsx } from "react/jsx-runtime";
// src/agent/conversation-surface/components/composer/NewChatButton.tsx
function NewChatButton({ onClick, disabled, label = "New chat" }) {
	return /* @__PURE__ */ jsx("div", {
		style: {
			display: "flex",
			justifyContent: "flex-end",
			marginBottom: "0.5rem"
		},
		children: /* @__PURE__ */ jsx("button", {
			onClick,
			disabled,
			style: {
				padding: "0.35rem 0.75rem",
				borderRadius: 8,
				border: "1px solid rgba(255,255,255,0.15)",
				background: "transparent",
				color: "#94a3b8",
				fontSize: "0.8rem",
				cursor: disabled ? "not-allowed" : "pointer",
				opacity: disabled ? .5 : 1
			},
			children: label
		})
	});
}
export { NewChatButton };

//# sourceMappingURL=NewChatButton.js.map