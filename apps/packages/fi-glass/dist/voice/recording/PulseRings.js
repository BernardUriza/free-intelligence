"use client";
import { motion } from "framer-motion";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/voice/recording/PulseRings.tsx
/**
* PulseRings - Animated Ring Effects for Recording
*
* Provides visual feedback during recording with multiple animation styles:
* - ping: Simple CSS ping animation
* - rings: Multiple concentric rings with staggered timing
* - vad: Voice Activity Detection responsive rings
*
* Used by: RecordingControls, VoiceMicButton
*/
/**
* Simple CSS ping animation
*/
function PingRings({ color = "yellow-500" }) {
	const bgClass = `rec-pulse-bg-${color}`;
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("div", { className: `rec-pulse-ping-primary ${bgClass}` }), /* @__PURE__ */ jsx("div", {
		className: `rec-pulse-ping-secondary ${bgClass}`,
		style: { animation: "pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite" }
	})] });
}
/**
* Multiple concentric rings with staggered timing
*/
function ConcentricRings({ color = "yellow-500" }) {
	const borderClass = `rec-pulse-border-${color}`;
	return /* @__PURE__ */ jsx(Fragment, { children: [
		{
			scale: 1.3,
			opacity: .4,
			delay: 0
		},
		{
			scale: 1.5,
			opacity: .3,
			delay: .2
		},
		{
			scale: 1.7,
			opacity: .2,
			delay: .4
		}
	].map((ring, i) => /* @__PURE__ */ jsx(motion.div, {
		className: `rec-pulse-concentric ${borderClass}`,
		initial: {
			scale: 1,
			opacity: ring.opacity
		},
		animate: {
			scale: [
				1,
				ring.scale,
				1
			],
			opacity: [
				ring.opacity,
				ring.opacity * .5,
				ring.opacity
			]
		},
		transition: {
			duration: 1.5,
			repeat: 1e400,
			ease: "easeInOut",
			delay: ring.delay
		}
	}, i)) });
}
/**
* VAD (Voice Activity Detection) responsive rings
* Animación REACTIVA: Los anillos se expanden/contraen AL RITMO de la voz
*
* Mapeo audioLevel (0-255) a escala:
* - Silencio (0-20):      scale = 1.0 (sin expansión)
* - Voz débil (21-80):    scale = 1.1-1.3
* - Voz normal (81-150):  scale = 1.3-1.6
* - Voz fuerte (151-255): scale = 1.6-2.0
*/
function VADRings({ audioLevel = 0, isSilent = true }) {
	const audioScale = !isSilent ? Math.max(1, 1 + audioLevel / 255 * 1) : 1;
	const ringColor = isSilent ? "rgb(239, 68, 68)" : "rgb(34, 197, 94)";
	return /* @__PURE__ */ jsx(Fragment, { children: [
		{
			baseScale: 1.2,
			opacityBase: .6
		},
		{
			baseScale: 1.4,
			opacityBase: .4
		},
		{
			baseScale: 1.6,
			opacityBase: .2
		}
	].map((ring, i) => /* @__PURE__ */ jsx(motion.div, {
		className: "rec-pulse-vad",
		style: { borderColor: ringColor },
		animate: {
			scale: audioScale * ring.baseScale,
			opacity: ring.opacityBase
		},
		transition: {
			duration: .2,
			ease: "easeOut"
		}
	}, i)) });
}
function PulseRings({ style, color = "yellow-500", audioLevel = 0, isSilent = true, className = "" }) {
	if (style === "none") return null;
	return /* @__PURE__ */ jsxs("div", {
		className: `rec-pulse-container ${className}`,
		children: [
			style === "ping" && /* @__PURE__ */ jsx(PingRings, { color }),
			style === "rings" && /* @__PURE__ */ jsx(ConcentricRings, { color }),
			style === "vad" && /* @__PURE__ */ jsx(VADRings, {
				audioLevel,
				isSilent
			})
		]
	});
}
export { PulseRings };

//# sourceMappingURL=PulseRings.js.map