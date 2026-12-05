"use client";
import { jsx, jsxs } from "react/jsx-runtime";
// src/messages/MessageModelBadge.tsx
function MessageModelBadge({ model, title = "Generado por {model}", label = "Powered by" }) {
	return /* @__PURE__ */ jsxs("span", {
		"data-fi-model-badge": "",
		title: title.replace("{model}", model),
		style: {
			display: "inline-flex",
			alignItems: "center",
			gap: 5,
			padding: "2px 8px",
			borderRadius: 9999,
			border: "1px solid rgba(255,255,255,0.1)",
			background: "rgba(15,23,42,0.5)",
			fontSize: 11,
			color: "#94a3b8"
		},
		children: [
			label,
			" ",
			/* @__PURE__ */ jsx("span", {
				style: { color: "var(--fi-accent, #34d399)" },
				children: model
			})
		]
	});
}
/** The badge for a stored message; nothing when the turn recorded no model. */
function defaultMessageBadge(message) {
	if (message.role !== "assistant") return void 0;
	const model = message.trace?.model?.trim();
	if (!model) return void 0;
	return /* @__PURE__ */ jsx(MessageModelBadge, { model });
}
export { MessageModelBadge, defaultMessageBadge };

//# sourceMappingURL=MessageModelBadge.js.map