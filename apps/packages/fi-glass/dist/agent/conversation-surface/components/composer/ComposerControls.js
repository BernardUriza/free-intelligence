"use client";
import { Loader2, Send, Square } from "lucide-react";
import { ComposerMicSlot } from "../../../../voice/ComposerMicSlot.js";
import { AudioVisualizer } from "../../../../voice/AudioVisualizer.js";
import "../../../../shell/touchTarget.js";
import { useComposerActionStyle, withComposerAction } from "../../../../composer/composerActionStyle.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/agent/conversation-surface/components/composer/ComposerControls.tsx
function ComposerControls({ dictation, micSlotOverride, micSlotClassName, micButtonClassName, voiceVisualizerClassName, voiceVisualizerBarClassName, showSendButton, canSend, isStreaming, onSend, onStop, sendLabel = "Enviar mensaje", stopLabel = "Detener respuesta", sendButtonClassName, sendButtonIconClassName, stopButtonClassName }) {
	useComposerActionStyle();
	const stopping = isStreaming && onStop != null;
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		micSlotOverride == null && dictation.micAvailable && dictation.isRecording && /* @__PURE__ */ jsx(AudioVisualizer, {
			levels: dictation.bands,
			active: dictation.isRecording,
			variant: "bars",
			label: "Nivel del micrófono",
			className: voiceVisualizerClassName,
			barClassName: voiceVisualizerBarClassName
		}),
		micSlotOverride != null ? micSlotOverride : dictation.micAvailable && /* @__PURE__ */ jsx(ComposerMicSlot, {
			available: true,
			recording: dictation.isRecording,
			busy: dictation.isTranscribing,
			onStart: dictation.startDictation,
			onStop: dictation.stopDictation,
			className: micSlotClassName,
			buttonClassName: micButtonClassName
		}),
		showSendButton && /* @__PURE__ */ jsx("button", {
			type: "button",
			onClick: stopping ? onStop : onSend,
			disabled: stopping ? false : !canSend,
			"aria-label": stopping ? stopLabel : sendLabel,
			"data-fi-composer-send-state": stopping ? "stop" : isStreaming ? "busy" : "send",
			className: [
				"fi-touch-target",
				withComposerAction("primary"),
				sendButtonClassName,
				stopping ? stopButtonClassName : void 0
			].filter(Boolean).join(" "),
			children: stopping ? /* @__PURE__ */ jsx(Square, {
				className: sendButtonIconClassName,
				fill: "currentColor",
				"aria-hidden": true
			}) : isStreaming ? /* @__PURE__ */ jsx(Loader2, {
				className: sendButtonIconClassName ? `${sendButtonIconClassName} animate-spin` : "animate-spin",
				"aria-hidden": true
			}) : /* @__PURE__ */ jsx(Send, {
				className: sendButtonIconClassName,
				"aria-hidden": true
			})
		})
	] });
}
export { ComposerControls };

//# sourceMappingURL=ComposerControls.js.map