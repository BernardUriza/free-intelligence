"use client";
import { useRef } from "react";
import { useDictation } from "../../../voice/useDictation.js";
// src/agent/conversation-surface/hooks/useSurfaceDictation.ts
/**
* fi-glass · conversation-surface/useSurfaceDictation — the surface's dictation
* (STT) wiring. Only live when the adapter can transcribe. The composer text
* typed before recording is captured as a prefix so dictation appends to it
* instead of clobbering it. useDictation is a no-op without `transcribe`, so
* calling it unconditionally (hooks rule) is safe.
*/
function useSurfaceDictation(options) {
	const { voiceAdapter, input, setInput, onVoiceError } = options;
	const micAvailable = typeof voiceAdapter?.transcribe === "function";
	const baseInputRef = useRef("");
	const dictation = useDictation(voiceAdapter, {
		onTranscriptUpdate: (full) => {
			const base = baseInputRef.current;
			setInput(base ? `${base} ${full}` : full);
		},
		onError: onVoiceError
	});
	return {
		micAvailable,
		isRecording: dictation.isRecording,
		isTranscribing: dictation.isTranscribing,
		bands: dictation.bands,
		startDictation: () => {
			baseInputRef.current = input;
			dictation.startRecording();
		},
		stopDictation: () => void dictation.stopRecording()
	};
}
export { useSurfaceDictation };

//# sourceMappingURL=useSurfaceDictation.js.map