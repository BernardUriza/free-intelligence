"use client";
import { jsx } from "react/jsx-runtime";
// src/messages/MessageReactions.tsx
const rowStyle = {
	display: "flex",
	flexWrap: "wrap",
	gap: "0.375rem",
	marginTop: "0.5rem"
};
const chipStyle = {
	display: "inline-flex",
	alignItems: "center",
	padding: "0.125rem 0.5rem",
	borderRadius: "9999px",
	border: "1px solid var(--fi-reaction-border, rgba(127, 127, 127, 0.35))",
	background: "var(--fi-reaction-bg, rgba(127, 127, 127, 0.12))",
	fontSize: "0.9375rem",
	lineHeight: 1.4
};
function MessageReactions({ reactions, className, chipClassName, ariaLabel = "Reacciones" }) {
	const chips = (reactions ?? []).map((r) => r.trim()).filter(Boolean);
	if (chips.length === 0) return null;
	return /* @__PURE__ */ jsx("div", {
		className,
		"data-fi-message-reactions": "",
		role: "list",
		"aria-label": ariaLabel,
		style: rowStyle,
		children: chips.map((emoji, i) => /* @__PURE__ */ jsx("span", {
			role: "listitem",
			className: chipClassName,
			style: chipStyle,
			children: emoji
		}, `${emoji}-${i}`))
	});
}
export { MessageReactions };

//# sourceMappingURL=MessageReactions.js.map