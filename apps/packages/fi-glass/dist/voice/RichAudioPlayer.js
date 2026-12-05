"use client";
import { AlertCircle, Loader2, Pause, Play, RotateCcw, RotateCw, Square } from "lucide-react";
import { FI_TOUCH_QUERY } from "../theme/breakpoints.js";
import { useEffect, useEffectEvent, useInsertionEffect } from "react";
import { useAudioPlayer } from "./useAudioPlayer.js";
import { FI_TOUCH_TARGET_CLASS, useTouchTargetStyle } from "../shell/touchTarget.js";
import { ensureStyleSheet } from "../style/ensureStyleSheet.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/voice/RichAudioPlayer.tsx
/**
* fi-glass · RichAudioPlayer — full playback controls over `useAudioPlayer`.
*
* The minimal `<AudioPlayer>` (play/pause + stop) stays untouched for existing
* consumers; this is the opt-in "rich" surface the og118 canary asked for:
* skip-back / play-pause / stop / skip-forward, a draggable progress scrubber,
* and a current-time / duration readout. It is pure presentation over the same
* headless engine — no synthesis, no STT, no network. Apps still own the
* VoiceAdapter and `useVoice`; this only PLAYS an already-resolved AudioSource.
*
* Accessibility: every control has a state-aware aria-label, the toggle exposes
* aria-pressed, the scrubber is a native range input with aria-valuetext in
* mm:ss, controls disable when there is nothing to play, and errors announce via
* role="alert".
*/
const SCRUBBER_STYLE_ID = "fi-audio-scrubber-style";
/**
* Injected idempotent stylesheet for the progress scrubber (same pattern as
* `ensureTouchTargetStyle`). A bare `<input type="range">` renders with the
* browser's native track + oversized thumb, which reads as foreign next to the
* glass controls; `accent-color` only tints it, it never re-draws it. The
* primitive owns the drawing: a 4px rounded track whose played portion fills
* with `currentColor` (driven by the `--fi-audio-progress` custom property set
* inline from playback state), so consumers pick the color with a plain text
* class (`text-emerald-400`) instead of `accent-*`.
*/
function ensureAudioScrubberStyle() {
	ensureStyleSheet(SCRUBBER_STYLE_ID, `
    input[data-fi-audio-progress] {
      -webkit-appearance: none;
      appearance: none;
      height: 16px;
      margin: 0;
      padding: 0;
      background: transparent;
    }
    input[data-fi-audio-progress]::-webkit-slider-runnable-track {
      height: 4px;
      border-radius: 9999px;
      background: linear-gradient(
        to right,
        currentColor var(--fi-audio-progress, 0%),
        rgba(148, 163, 184, 0.3) var(--fi-audio-progress, 0%)
      );
    }
    input[data-fi-audio-progress]::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 12px;
      height: 12px;
      margin-top: -4px;
      border-radius: 9999px;
      background: currentColor;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
    }
    input[data-fi-audio-progress]::-moz-range-track {
      height: 4px;
      border-radius: 9999px;
      background: rgba(148, 163, 184, 0.3);
    }
    input[data-fi-audio-progress]::-moz-range-progress {
      height: 4px;
      border-radius: 9999px;
      background: currentColor;
    }
    input[data-fi-audio-progress]::-moz-range-thumb {
      width: 12px;
      height: 12px;
      border: none;
      border-radius: 9999px;
      background: currentColor;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
    }
    input[data-fi-audio-progress]:disabled {
      opacity: 0.35;
    }
    @media ${FI_TOUCH_QUERY} {
      input[data-fi-audio-progress] {
        height: var(--fi-touch-target, 44px);
      }
    }
  `);
}
const ICON = "w-4 h-4";
const BTN = "p-2 disabled:opacity-40";
/**
* Format seconds as mm:ss (or h:mm:ss past an hour). Pure + exported so the
* readout formatting is unit-tested without rendering. Guards NaN/negatives
* (duration is NaN until metadata loads) by collapsing them to 0:00.
*/
function formatPlaybackTime(seconds) {
	if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
	const total = Math.floor(seconds);
	const h = Math.floor(total / 3600);
	const m = Math.floor(total % 3600 / 60);
	const s = total % 60;
	const ss = String(s).padStart(2, "0");
	if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${ss}`;
	return `${m}:${ss}`;
}
function RichAudioPlayer({ source, autoPlay = false, skipSeconds = 10, compact = false, showTime = true, onError, onEnded, className, buttonClassName, iconClassName, progressClassName }) {
	const { load, play, toggle, stop, seek, seekBy, isPlaying, isLoading, error, currentSrc, duration, currentTime } = useAudioPlayer({
		onError,
		onEnded
	});
	const sourceKey = source == null ? null : source instanceof Blob ? source : source.url;
	const loadCurrentSource = useEffectEvent(() => {
		if (!source) return;
		load(source);
		if (autoPlay) play();
	});
	useEffect(() => {
		loadCurrentSource();
	}, [sourceKey, autoPlay]);
	const hasSource = currentSrc !== null;
	const canSeek = hasSource && duration > 0;
	useTouchTargetStyle();
	useInsertionEffect(() => {
		ensureAudioScrubberStyle();
	}, []);
	const progressPct = duration > 0 ? Math.min(100, currentTime / duration * 100) : 0;
	const btnClass = `${FI_TOUCH_TARGET_CLASS} ${buttonClassName ?? BTN}`;
	const iconClass = iconClassName ?? ICON;
	const positionLabel = `${formatPlaybackTime(currentTime)} / ${formatPlaybackTime(duration)}`;
	const timeLabel = compact ? formatPlaybackTime(currentTime > 0 ? currentTime : duration) : positionLabel;
	return /* @__PURE__ */ jsxs("div", {
		className,
		"data-fi-audio-player": "rich",
		role: "group",
		"aria-label": "Controles de reproducción de audio",
		children: [
			!compact && /* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: () => seekBy(-skipSeconds),
				disabled: !canSeek,
				"aria-label": `Retroceder ${skipSeconds} segundos`,
				className: btnClass,
				children: /* @__PURE__ */ jsx(RotateCcw, {
					className: iconClass,
					"aria-hidden": true
				})
			}),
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
			!compact && /* @__PURE__ */ jsx("button", {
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
			!compact && /* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: () => seekBy(skipSeconds),
				disabled: !canSeek,
				"aria-label": `Avanzar ${skipSeconds} segundos`,
				className: btnClass,
				children: /* @__PURE__ */ jsx(RotateCw, {
					className: iconClass,
					"aria-hidden": true
				})
			}),
			/* @__PURE__ */ jsx("input", {
				type: "range",
				min: 0,
				max: duration > 0 ? duration : 0,
				step: .1,
				value: Math.min(currentTime, duration > 0 ? duration : currentTime),
				onChange: (e) => seek(Number(e.target.value)),
				disabled: !canSeek,
				"aria-label": "Progreso de reproducción",
				"aria-valuetext": positionLabel,
				className: progressClassName,
				style: { "--fi-audio-progress": `${progressPct}%` },
				"data-fi-audio-progress": ""
			}),
			showTime ? /* @__PURE__ */ jsx("span", {
				"data-fi-audio-time": "",
				"aria-hidden": true,
				className: "text-xs tabular-nums shrink-0",
				children: timeLabel
			}) : null,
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
export { RichAudioPlayer, formatPlaybackTime };

//# sourceMappingURL=RichAudioPlayer.js.map