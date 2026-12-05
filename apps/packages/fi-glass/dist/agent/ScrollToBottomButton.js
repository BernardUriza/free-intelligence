"use client";
import { ChevronDown } from "lucide-react";
import { FI_TOUCH_TARGET_CLASS, useTouchTargetStyle } from "../shell/touchTarget.js";
import { jsx } from "react/jsx-runtime";
// src/agent/ScrollToBottomButton.tsx
const placement = {
	position: "absolute",
	bottom: 12,
	left: "50%",
	transform: "translateX(-50%)"
};
const skin = {
	width: 32,
	height: 32,
	borderRadius: 9999,
	border: "1px solid rgba(255,255,255,0.15)",
	background: "rgba(15,23,42,0.85)",
	color: "#e2e8f0",
	display: "flex",
	alignItems: "center",
	justifyContent: "center",
	cursor: "pointer",
	backdropFilter: "blur(4px)",
	WebkitBackdropFilter: "blur(4px)",
	boxShadow: "0 2px 8px rgba(0,0,0,0.35)"
};
function ScrollToBottomButton({ onClick, label = "Ir al final", className, iconClassName }) {
	useTouchTargetStyle();
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		onClick,
		"aria-label": label,
		className: className ? `fi-scroll-to-bottom ${FI_TOUCH_TARGET_CLASS} ${className}` : `fi-scroll-to-bottom ${FI_TOUCH_TARGET_CLASS}`,
		style: className ? placement : {
			...placement,
			...skin
		},
		children: /* @__PURE__ */ jsx(ChevronDown, {
			size: 16,
			className: iconClassName,
			"aria-hidden": true
		})
	});
}
export { ScrollToBottomButton };

//# sourceMappingURL=ScrollToBottomButton.js.map