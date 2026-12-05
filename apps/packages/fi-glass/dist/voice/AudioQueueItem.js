"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCheck, CheckCircle2, FileAudio, Loader2, Mic, PauseCircle, Play, RotateCcw, Trash2 } from "lucide-react";
import { artifactLabel, formatArtifactDuration, formatArtifactSize } from "./audioArtifact.js";
import "../theme/accentClasses.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/voice/AudioQueueItem.tsx
function StateIcon({ state }) {
	const base = "w-4 h-4 shrink-0";
	switch (state) {
		case "recording": return /* @__PURE__ */ jsx(Mic, { className: `${base} text-red-400 animate-pulse` });
		case "paused": return /* @__PURE__ */ jsx(PauseCircle, { className: `${base} text-yellow-400` });
		case "stopping": return /* @__PURE__ */ jsx(Loader2, { className: `${base} text-amber-400 animate-spin` });
		case "transcribed": return /* @__PURE__ */ jsx(CheckCircle2, { className: `${base} text-green-400` });
		case "failed": return /* @__PURE__ */ jsx(AlertCircle, { className: `${base} text-red-400` });
		case "transcribing":
		case "uploading": return /* @__PURE__ */ jsx(Loader2, { className: `${base} text-blue-400 animate-spin` });
		default: return /* @__PURE__ */ jsx(FileAudio, { className: `${base} text-gray-400` });
	}
}
function AudioQueueItem({ artifact, onTranscribe, onRetry, onDelete, onArchive, onGetPlaybackUrl, className = "" }) {
	const [playing, setPlaying] = useState(false);
	const clipRef = useRef(null);
	const releaseClip = useCallback(() => {
		const clip = clipRef.current;
		clipRef.current = null;
		if (!clip) return;
		clip.el.pause();
		URL.revokeObjectURL(clip.url);
	}, []);
	useEffect(() => releaseClip, [artifact.id, releaseClip]);
	const handlePlay = useCallback(async () => {
		if (!onGetPlaybackUrl) return;
		const clip = clipRef.current;
		if (clip && playing) {
			clip.el.pause();
			setPlaying(false);
			return;
		}
		if (clip) {
			setPlaying(true);
			clip.el.play().catch(() => setPlaying(false));
			return;
		}
		const url = await onGetPlaybackUrl(artifact.id);
		if (!url) return;
		const el = new Audio(url);
		clipRef.current = {
			el,
			url
		};
		setPlaying(true);
		el.play().catch(() => setPlaying(false));
		const finished = () => {
			setPlaying(false);
			if (clipRef.current?.el === el) releaseClip();
		};
		el.addEventListener("ended", finished);
		el.addEventListener("error", finished);
	}, [
		artifact.id,
		onGetPlaybackUrl,
		playing,
		releaseClip
	]);
	const canTranscribe = artifact.state === "queued" || artifact.state === "saved";
	const canRetry = artifact.state === "failed";
	const canPlay = !!onGetPlaybackUrl && artifact.size > 0 && artifact.state !== "recording" && artifact.state !== "paused";
	const isBusy = artifact.state === "transcribing" || artifact.state === "uploading";
	return /* @__PURE__ */ jsxs("div", {
		className: `flex items-start gap-3 p-3 rounded-lg bg-white/5 border border-white/10 ${className}`,
		children: [
			/* @__PURE__ */ jsx(StateIcon, { state: artifact.state }),
			/* @__PURE__ */ jsxs("div", {
				className: "flex-1 min-w-0 space-y-0.5",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-2 text-xs",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "font-medium text-white/80",
								children: artifactLabel(artifact.state)
							}),
							/* @__PURE__ */ jsx("span", {
								className: "text-white/40",
								children: "·"
							}),
							/* @__PURE__ */ jsx("span", {
								className: "text-white/50",
								children: formatArtifactDuration(artifact.durationMs)
							}),
							/* @__PURE__ */ jsx("span", {
								className: "text-white/40",
								children: "·"
							}),
							/* @__PURE__ */ jsx("span", {
								className: "text-white/50",
								children: formatArtifactSize(artifact.size)
							})
						]
					}),
					artifact.state === "transcribed" && artifact.transcript && /* @__PURE__ */ jsx("p", {
						className: "text-xs text-white/60 truncate",
						children: artifact.transcript
					}),
					artifact.state === "failed" && artifact.errorMessage && /* @__PURE__ */ jsx("p", {
						className: "text-xs text-red-400/80 truncate",
						children: artifact.errorMessage
					}),
					/* @__PURE__ */ jsx("p", {
						className: "text-[10px] text-white/30",
						children: new Date(artifact.createdAt).toLocaleString("es-MX", {
							hour: "2-digit",
							minute: "2-digit",
							day: "numeric",
							month: "short"
						})
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "flex items-center gap-1 shrink-0",
				children: [
					canPlay && /* @__PURE__ */ jsx("button", {
						onClick: handlePlay,
						disabled: isBusy,
						className: "p-1.5 rounded-md hover:bg-white/10 text-white/50 hover:text-white/80 transition-colors",
						"aria-label": playing ? "Pausar" : "Reproducir",
						children: /* @__PURE__ */ jsx(Play, { className: "w-3.5 h-3.5" })
					}),
					canTranscribe && onTranscribe && /* @__PURE__ */ jsx("button", {
						onClick: () => onTranscribe(artifact.id),
						disabled: isBusy,
						className: "px-2 py-1 rounded-md text-xs bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 transition-colors",
						children: "Transcribir"
					}),
					canRetry && onRetry && /* @__PURE__ */ jsx("button", {
						onClick: () => onRetry(artifact.id),
						className: "p-1.5 rounded-md hover:bg-white/10 text-yellow-400/70 hover:text-yellow-400 transition-colors",
						"aria-label": "Reintentar transcripción",
						children: /* @__PURE__ */ jsx(RotateCcw, { className: "w-3.5 h-3.5" })
					}),
					artifact.state === "transcribed" && onArchive && /* @__PURE__ */ jsx("button", {
						onClick: () => onArchive(artifact.id),
						className: `fi-audio-item-archive p-1.5 rounded-md hover:bg-white/10 text-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_60%,transparent)] hover:text-[color:var(--fi-accent,#34d399)] transition-colors`,
						"aria-label": "Marcar como enviado al chat",
						title: "Marcar como enviado al chat",
						children: /* @__PURE__ */ jsx(CheckCheck, { className: "w-3.5 h-3.5" })
					}),
					onDelete && artifact.state !== "recording" && artifact.state !== "paused" && /* @__PURE__ */ jsx("button", {
						onClick: () => onDelete(artifact.id),
						disabled: isBusy,
						className: "p-1.5 rounded-md hover:bg-white/10 text-white/30 hover:text-red-400 transition-colors",
						"aria-label": "Eliminar audio",
						children: /* @__PURE__ */ jsx(Trash2, { className: "w-3.5 h-3.5" })
					})
				]
			})
		]
	});
}
export { AudioQueueItem };

//# sourceMappingURL=AudioQueueItem.js.map