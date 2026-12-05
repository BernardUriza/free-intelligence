"use client";
import { AlertCircle, Loader2, Pause, Play, Square } from "lucide-react";
import { useEffect } from "react";
import { useAudioPlayer } from "./useAudioPlayer.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/voice/AudioPlayer.tsx
/**
* fi-glass · AudioPlayer — minimal, accessible playback controls for TTS audio.
*
* Presentation over `useAudioPlayer`: a play/pause toggle, a stop button, and
* visible loading/error state. Self-contained — pass an `AudioSource` and it
* loads it (and revokes the object URL on unmount via the hook). Pure styling
* hooks (className overrides) like SpeakButton/CopyButton; drop it by not
* rendering it. The app still owns synthesis (useVoice) and the VoiceAdapter.
*
* Accessibility: the toggle exposes aria-pressed + a state-aware aria-label, the
* stop button is disabled when there is nothing to stop, and the error is
* announced via role="alert".
*/
const ICON = "w-4 h-4";
const BTN = "p-2 disabled:opacity-40";
function AudioPlayer({ source, autoPlay = false, onError, onEnded, className, buttonClassName, iconClassName }) {
	const { load, play, toggle, stop, isPlaying, isLoading, error, currentSrc } = useAudioPlayer({
		onError,
		onEnded
	});
	useEffect(() => {
		if (!source) return;
		load(source);
		if (autoPlay) play();
	}, [
		source,
		autoPlay,
		load,
		play
	]);
	const hasSource = currentSrc !== null;
	const btnClass = buttonClassName ?? BTN;
	const iconClass = iconClassName ?? ICON;
	return /* @__PURE__ */ jsxs("div", {
		className,
		"data-fi-audio-player": "",
		children: [
			/* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: () => void toggle(),
				disabled: !hasSource || isLoading,
				"aria-pressed": isPlaying,
				"aria-label": isPlaying ? "Pausar audio" : "Reproducir audio",
				className: btnClass,
				children: isLoading ? /* @__PURE__ */ jsx(Loader2, {
					className: `${iconClass} animate-spin`,
					"aria-hidden": true
				}) : isPlaying ? /* @__PURE__ */ jsx(Pause, {
					className: iconClass,
					"aria-hidden": true
				}) : /* @__PURE__ */ jsx(Play, {
					className: iconClass,
					"aria-hidden": true
				})
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: stop,
				disabled: !hasSource,
				"aria-label": "Detener audio",
				className: btnClass,
				children: /* @__PURE__ */ jsx(Square, {
					className: iconClass,
					"aria-hidden": true
				})
			}),
			error ? /* @__PURE__ */ jsxs("span", {
				role: "alert",
				className: "inline-flex items-center gap-1 text-xs",
				children: [/* @__PURE__ */ jsx(AlertCircle, {
					className: iconClass,
					"aria-hidden": true
				}), "Error de audio"]
			}) : null
		]
	});
}
export { AudioPlayer };

//# sourceMappingURL=AudioPlayer.js.map