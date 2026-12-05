"use client";
import { Loader2, Mic, Square } from "lucide-react";
import { motion } from "framer-motion";
import { RecordingButton } from "./recording/RecordingButton.js";
import { PulseRings } from "./recording/PulseRings.js";
import { RecordingTimer } from "./recording/RecordingTimer.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/voice/VoiceMicButton.tsx
/**
* VoiceMicButton Component
*
* Compact microphone button for chat with VAD (Voice Activity Detection).
* Uses shared recording primitives from ./recording.
*
* Features:
* - VAD rings that respond to audio level
* - Color feedback: green (voice), red (silent)
* - Compact design for chat toolbar
* - Recording timer display
*
* Refactored: 2025-12-11 - Uses shared recording primitives
*/
function deriveState(isRecording, isTranscribing) {
	if (isTranscribing && !isRecording) return "processing";
	if (isRecording) return "recording";
	return "idle";
}
function getButtonColor(state, isSilent) {
	if (state === "recording") return isSilent ? "bg-red-500 hover:bg-red-600 text-white" : "bg-green-500 hover:bg-green-600 text-white";
	if (state === "processing") return "bg-blue-500 text-white";
	return "bg-gray-200 hover:bg-gray-300 text-gray-700 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-200";
}
function VoiceMicButton({ isRecording, isTranscribing, audioLevel, isSilent, recordingTime, onStart, onStop, className = "" }) {
	const state = deriveState(isRecording, isTranscribing);
	const isDisabled = isTranscribing && !isRecording;
	const handleClick = () => {
		if (isRecording) onStop();
		else if (!isTranscribing) onStart();
	};
	const icon = isTranscribing ? Loader2 : isRecording ? Square : Mic;
	const iconColor = state === "idle" ? "text-gray-700 dark:text-gray-200" : "text-white";
	return /* @__PURE__ */ jsxs("div", {
		className: `relative inline-flex items-center gap-3 ${className}`,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "relative",
				children: [isRecording && /* @__PURE__ */ jsx(PulseRings, {
					style: "vad",
					audioLevel,
					isSilent
				}), /* @__PURE__ */ jsx(motion.div, {
					animate: { scale: isRecording && !isSilent ? [
						1,
						1.05,
						1
					] : 1 },
					transition: {
						duration: .6,
						repeat: isRecording && !isSilent ? 1e400 : 0,
						ease: "easeInOut"
					},
					children: /* @__PURE__ */ jsx(RecordingButton, {
						size: "md",
						bgColor: getButtonColor(state, isSilent),
						icon,
						iconSpin: isTranscribing && !isRecording,
						iconColor,
						disabled: isDisabled,
						onClick: handleClick,
						ariaLabel: isRecording ? "Detener grabación" : "Iniciar grabación de voz",
						className: "relative z-10"
					})
				})]
			}),
			isRecording && /* @__PURE__ */ jsx(motion.div, {
				initial: {
					opacity: 0,
					x: -10
				},
				animate: {
					opacity: 1,
					x: 0
				},
				exit: {
					opacity: 0,
					x: -10
				},
				children: /* @__PURE__ */ jsx(RecordingTimer, {
					time: recordingTime,
					size: "sm",
					showDot: true,
					textColor: "text-gray-700 dark:text-gray-300"
				})
			}),
			isTranscribing && !isRecording && /* @__PURE__ */ jsx(motion.div, {
				initial: { opacity: 0 },
				animate: { opacity: 1 },
				className: "text-sm text-blue-600 dark:fi-text-primary font-medium",
				children: "Transcribiendo..."
			})
		]
	});
}
export { VoiceMicButton };

//# sourceMappingURL=VoiceMicButton.js.map