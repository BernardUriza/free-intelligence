"use client";
import { useTouchTargetStyle, withTouchTarget } from "../../../../shell/touchTarget.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/agent/conversation-surface/components/transcript/TurnErrorBanner.tsx
/**
* fi-glass · conversation-surface/TurnErrorBanner — recoverable turn-failure UI
* (B3-FIGLASS-8). Rendered when the conversation carries a turnError (a
* hung/timed-out or errored turn) INSTEAD of the zombie "thinking…" panel: the
* watchdog/error already dropped the surface out of streaming. Style/copy hooks
* are the consumer's; sensible defaults render without any.
*
* The same anatomy carries a waiting NOTICE (`tone="info"`, no retry): a turn
* the engine released without its answer (OG118-EXTERNAL-TURN-1) is not a
* failure, so it reads as status, never as an alert.
*/
const TONES = {
	error: {
		border: "rgba(248,113,113,0.35)",
		background: "rgba(248,113,113,0.08)",
		text: "#fca5a5"
	},
	info: {
		border: "rgba(96,165,250,0.35)",
		background: "rgba(96,165,250,0.08)",
		text: "#93c5fd"
	}
};
const BUTTON_STYLE = {
	padding: "0.35rem 0.75rem",
	borderRadius: 8,
	border: "1px solid rgba(255,255,255,0.2)",
	background: "transparent",
	color: "#e2e8f0",
	fontSize: "0.8rem",
	cursor: "pointer"
};
function TurnErrorBanner({ error, onRetry, onDismiss, tone = "error", className, retryLabel = "Reintentar", dismissLabel = "Descartar", retryButtonClassName, dismissButtonClassName }) {
	useTouchTargetStyle();
	const colors = TONES[tone];
	return /* @__PURE__ */ jsxs("div", {
		role: tone === "info" ? "status" : "alert",
		className,
		style: {
			marginTop: "1rem",
			padding: "0.75rem 1rem",
			borderRadius: 10,
			border: `1px solid ${colors.border}`,
			background: colors.background,
			display: "flex",
			flexWrap: "wrap",
			alignItems: "center",
			gap: "0.75rem"
		},
		children: [
			/* @__PURE__ */ jsx("span", {
				style: {
					color: colors.text,
					fontSize: "0.85rem",
					flex: 1,
					minWidth: 0
				},
				children: error.message
			}),
			onRetry && /* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: onRetry,
				className: withTouchTarget(retryButtonClassName),
				style: retryButtonClassName ? void 0 : BUTTON_STYLE,
				children: retryLabel
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: onDismiss,
				className: withTouchTarget(dismissButtonClassName),
				style: dismissButtonClassName ? void 0 : {
					...BUTTON_STYLE,
					opacity: .7
				},
				children: dismissLabel
			})
		]
	});
}
export { TurnErrorBanner };

//# sourceMappingURL=TurnErrorBanner.js.map