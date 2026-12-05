"use client";
import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { jsx, jsxs } from "react/jsx-runtime";
// src/voice/recording/StatusText.tsx
/**
* StatusText - Recording Status Display Component
*
* Shows current recording status with optional loader.
* Used by: RecordingControls, VoiceMicButton
*/
function StatusText({ text, color = "rec-status-color-default", showLoader = false, animate = false, className = "" }) {
	const content = /* @__PURE__ */ jsxs("div", {
		className: `rec-status-wrap ${color} ${className}`,
		children: [showLoader && /* @__PURE__ */ jsx(Loader2, { className: "rec-status-loader" }), /* @__PURE__ */ jsx("p", {
			className: "rec-status-text",
			children: text
		})]
	});
	if (animate) return /* @__PURE__ */ jsx(motion.div, {
		initial: { opacity: .7 },
		animate: { opacity: [
			.7,
			1,
			.7
		] },
		transition: {
			duration: 1.5,
			repeat: 1e400,
			ease: "easeInOut"
		},
		children: content
	});
	return content;
}
export { StatusText };

//# sourceMappingURL=StatusText.js.map