"use client";
import { useEffect, useState } from "react";
import { ArrowUp, Loader2, Play, RotateCcw, Trash2 } from "lucide-react";
import { formatArtifactDuration, formatArtifactSize } from "./audioArtifact.js";
import { RichAudioPlayer } from "./RichAudioPlayer.js";
import { FI_TOUCH_TARGET_CLASS, useTouchTargetStyle } from "../shell/touchTarget.js";
import { ACCENT_TEXT } from "../theme/accentClasses.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/voice/AudioDraftPlayer.tsx
function AudioDraftPlayer({ artifact, onGetPlaybackUrl, onPrimary, onDiscard, onRetry, onResume, pausedPreview = null, primaryActionLabel = "Transcribir", variant = "card", className = "" }) {
	useTouchTargetStyle();
	const compactPlayer = variant === "row";
	const isPaused = artifact.state === "paused";
	const isSaving = artifact.state === "stopping";
	const isBusy = artifact.state === "transcribing" || artifact.state === "uploading";
	const isFailed = artifact.state === "failed";
	const hasBlob = artifact.size > 0 && !isSaving && !isPaused;
	const [playbackUrl, setPlaybackUrl] = useState(null);
	useEffect(() => {
		if (!onGetPlaybackUrl || !hasBlob) return;
		let cancelled = false;
		let url = null;
		onGetPlaybackUrl(artifact.id).then((resolved) => {
			if (cancelled) {
				if (resolved) URL.revokeObjectURL(resolved);
				return;
			}
			url = resolved;
			setPlaybackUrl(resolved);
		});
		return () => {
			cancelled = true;
			if (url) URL.revokeObjectURL(url);
			setPlaybackUrl(null);
		};
	}, [
		artifact.id,
		hasBlob,
		onGetPlaybackUrl
	]);
	return /* @__PURE__ */ jsxs("div", {
		className: variant === "row" ? `fi-audio-draft fi-audio-draft--row flex items-center gap-3 px-2 py-1.5 ${className}` : `fi-audio-draft flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/[0.07] border border-white/[0.14] backdrop-blur-xl shadow-lg shadow-black/30 ${className}`,
		role: "group",
		"aria-label": "Audio grabado",
		children: [isPaused && pausedPreview ? /* @__PURE__ */ jsxs("div", {
			className: "flex items-center gap-2 flex-1 min-w-0",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "fi-audio-draft-pauseddot shrink-0 w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse",
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ jsx(RichAudioPlayer, {
					source: pausedPreview,
					compact: compactPlayer,
					className: "fi-audio-draft-player flex items-center gap-1 flex-1 min-w-0",
					buttonClassName: "p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors",
					iconClassName: "w-4 h-4",
					progressClassName: "flex-1 min-w-0 text-amber-400 cursor-pointer disabled:cursor-not-allowed"
				}),
				/* @__PURE__ */ jsx("span", {
					className: "hidden sm:inline text-xs font-medium text-amber-300/80 shrink-0",
					children: "En pausa"
				})
			]
		}) : isPaused ? /* @__PURE__ */ jsxs("div", {
			className: "flex items-center gap-2.5 flex-1 min-w-0",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "fi-audio-draft-pauseddot shrink-0 w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse",
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ jsx("span", {
					className: "text-sm tabular-nums text-white/80",
					children: formatArtifactDuration(artifact.durationMs)
				}),
				/* @__PURE__ */ jsx("span", {
					className: "text-xs font-medium text-amber-300/80",
					children: "Grabación en pausa"
				})
			]
		}) : /* @__PURE__ */ jsxs("div", {
			className: "flex items-center gap-2 flex-1 min-w-0",
			children: [
				/* @__PURE__ */ jsx(RichAudioPlayer, {
					source: playbackUrl ? { url: playbackUrl } : null,
					compact: compactPlayer,
					className: "fi-audio-draft-player flex items-center gap-1 flex-1 min-w-0",
					buttonClassName: "p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors",
					iconClassName: "w-4 h-4",
					progressClassName: `flex-1 min-w-0 ${ACCENT_TEXT} cursor-pointer disabled:cursor-not-allowed`
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "hidden sm:flex items-center gap-1.5 shrink-0 text-xs text-white/45",
					children: [
						artifact.size > 0 && /* @__PURE__ */ jsx("span", { children: formatArtifactSize(artifact.size) }),
						isSaving && /* @__PURE__ */ jsxs("span", {
							className: "inline-flex items-center gap-1 text-amber-400/70",
							children: [/* @__PURE__ */ jsx(Loader2, {
								className: "w-3.5 h-3.5 animate-spin",
								"aria-hidden": true
							}), "Guardando…"]
						}),
						isBusy && /* @__PURE__ */ jsx("span", {
							className: "text-blue-400/70",
							children: "Transcribiendo…"
						})
					]
				}),
				isFailed && artifact.errorMessage && /* @__PURE__ */ jsx("span", {
					role: "alert",
					className: "text-xs text-red-400/80 truncate shrink min-w-0",
					children: artifact.errorMessage
				})
			]
		}), /* @__PURE__ */ jsxs("div", {
			className: "flex items-center gap-1 shrink-0",
			children: [onDiscard && !isBusy && /* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: () => onDiscard(artifact.id),
				"aria-label": "Descartar grabación",
				className: `fi-touch-target fi-audio-draft-discard p-2 rounded-xl text-white/35 hover:text-red-400 hover:bg-white/10 transition-colors`,
				children: /* @__PURE__ */ jsx(Trash2, { className: "w-4 h-4" })
			}), onResume ? /* @__PURE__ */ jsxs("button", {
				type: "button",
				onClick: onResume,
				"aria-label": "Reanudar grabación",
				className: `${FI_TOUCH_TARGET_CLASS} fi-audio-draft-resume flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 transition-all active:scale-95`,
				children: [/* @__PURE__ */ jsx(Play, { className: "w-3.5 h-3.5 ml-0.5" }), "Reanudar"]
			}) : isFailed && onRetry ? /* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: () => onRetry(artifact.id),
				"aria-label": "Reintentar",
				className: `${FI_TOUCH_TARGET_CLASS} fi-audio-draft-retry p-2 rounded-xl text-amber-400/80 hover:text-amber-400 hover:bg-white/10 transition-colors`,
				children: /* @__PURE__ */ jsx(RotateCcw, { className: "w-4 h-4" })
			}) : onPrimary && /* @__PURE__ */ jsxs("button", {
				type: "button",
				onClick: () => onPrimary(artifact.id),
				disabled: isSaving || isBusy,
				className: `fi-touch-target fi-audio-draft-primary flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_20%,transparent)] hover:bg-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_30%,transparent)] text-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_70%,white)] disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95`,
				children: [/* @__PURE__ */ jsx(ArrowUp, { className: "w-3.5 h-3.5" }), primaryActionLabel]
			})]
		})]
	});
}
export { AudioDraftPlayer };

//# sourceMappingURL=AudioDraftPlayer.js.map