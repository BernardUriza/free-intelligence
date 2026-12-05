"use client";
import { useEffect, useState } from "react";
import { Info, Loader2, Trash2 } from "lucide-react";
import { AudioQueueItem } from "./AudioQueueItem.js";
import { formatArtifactSize } from "./audioArtifact.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/voice/AudioQueuePanel.tsx
const DEFAULT_PRIVACY_NOTICE = "Tu audio se guarda localmente hasta que lo transcribas o elimines. No se envía al servidor hasta que lo solicites.";
const DEFAULT_PRIVACY_NOTICE_MS = 35e3;
function AudioQueuePanel({ queue, className = "", privacyNotice = DEFAULT_PRIVACY_NOTICE, privacyNoticeMs = DEFAULT_PRIVACY_NOTICE_MS, maxVisible = 6, excludeIds = [] }) {
	const { artifacts, isLoading, transcribeArtifact, retryTranscription, deleteArtifact, archiveArtifact, clearTranscribed, getPlaybackUrl } = queue;
	const [showNotice, setShowNotice] = useState(true);
	useEffect(() => {
		if (!privacyNoticeMs) return;
		const t = setTimeout(() => setShowNotice(false), privacyNoticeMs);
		return () => clearTimeout(t);
	}, [privacyNoticeMs]);
	const visible = artifacts.filter((a) => a.state !== "deleted" && a.state !== "archived" && !excludeIds.includes(a.id));
	const hasTranscribed = visible.some((a) => a.state === "transcribed");
	const visibleBytes = visible.reduce((s, a) => s + a.size, 0);
	if (isLoading) return /* @__PURE__ */ jsx("div", {
		className: `flex items-center justify-center p-4 ${className}`,
		children: /* @__PURE__ */ jsx(Loader2, { className: "w-4 h-4 text-white/40 animate-spin" })
	});
	if (visible.length === 0) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: `space-y-2 ${className}`,
		children: [
			showNotice && /* @__PURE__ */ jsxs("div", {
				className: "fi-audio-queue-notice flex items-start gap-2 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20",
				children: [/* @__PURE__ */ jsx(Info, { className: "w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" }), /* @__PURE__ */ jsx("p", {
					className: "text-[11px] text-blue-200/70 leading-relaxed",
					children: privacyNotice
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "flex items-center justify-between px-1",
				children: [/* @__PURE__ */ jsxs("span", {
					className: "text-xs text-white/50",
					children: [
						visible.length,
						" audio",
						visible.length !== 1 ? "s" : "",
						" · ",
						formatArtifactSize(visibleBytes)
					]
				}), hasTranscribed && /* @__PURE__ */ jsxs("button", {
					onClick: clearTranscribed,
					className: "flex items-center gap-1 text-xs text-white/40 hover:text-white/70 transition-colors",
					children: [/* @__PURE__ */ jsx(Trash2, { className: "w-3 h-3" }), "Limpiar transcritos"]
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "space-y-1.5 overflow-y-auto",
				style: { maxHeight: `${maxVisible * 68}px` },
				children: visible.map((artifact) => /* @__PURE__ */ jsx(AudioQueueItem, {
					artifact,
					onTranscribe: transcribeArtifact,
					onRetry: retryTranscription,
					onDelete: deleteArtifact,
					onArchive: archiveArtifact,
					onGetPlaybackUrl: getPlaybackUrl
				}, artifact.id))
			})
		]
	});
}
export { AudioQueuePanel };

//# sourceMappingURL=AudioQueuePanel.js.map