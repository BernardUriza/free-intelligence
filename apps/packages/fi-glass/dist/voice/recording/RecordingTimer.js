"use client";
import { motion } from "framer-motion";
import { jsx, jsxs } from "react/jsx-runtime";
// src/voice/recording/RecordingTimer.tsx
/**
* RecordingTimer - Shared Timer Display Component
*
* Displays recording time in MM:SS format.
* Used by: RecordingControls, VoiceMicButton
*
* Features:
* - Multiple size variants
* - Optional recording dot indicator
* - Configurable colors
*/
/**
* Format seconds to MM:SS string
*/
function formatRecordingTime(seconds) {
	return `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, "0")}`;
}
const SIZE_CLASSES = {
	sm: "rec-timer-sm",
	md: "rec-timer-md",
	lg: "rec-timer-lg"
};
function RecordingTimer({ time, visible = true, size = "md", showDot = false, textColor = "rec-timer-text-white", dotColor = "rec-timer-dot-red", className = "" }) {
	if (!visible || time <= 0) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: `rec-timer-wrap ${SIZE_CLASSES[size]} ${className}`,
		children: [showDot && /* @__PURE__ */ jsx(motion.div, {
			className: `rec-timer-dot ${dotColor}`,
			animate: { opacity: [
				1,
				.3,
				1
			] },
			transition: {
				duration: 1.5,
				repeat: 1e400,
				ease: "easeInOut"
			}
		}), /* @__PURE__ */ jsx("span", {
			className: `${textColor} rec-timer-value`,
			children: formatRecordingTime(time)
		})]
	});
}
export { RecordingTimer, formatRecordingTime };

//# sourceMappingURL=RecordingTimer.js.map