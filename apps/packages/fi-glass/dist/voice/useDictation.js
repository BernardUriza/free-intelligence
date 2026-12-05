"use client";
import { useCallback, useState } from "react";
import { useRecorder } from "./useRecorder.js";
import { useAudioAnalysis } from "./useAudioAnalysis.js";
// src/voice/useDictation.ts
/**
* fi-glass · useDictation — STT orchestration that consumes a VoiceAdapter.
*
* Drives the recording engine (useRecorder + useAudioAnalysis), feeds each
* chunk to `adapter.transcribe`, and accumulates the running transcript. fi-glass
* never touches endpoints/auth/sessions — the adapter owns all of that. An app
* with no `transcribe` capability (or no adapter) simply gets no dictation.
*
* Chunking is the consumer's call (`timeSliceMs`): a streaming backend uses the
* 0-based `index`; a one-shot backend (single big chunk on stop) ignores it.
*/
function useDictation(adapter, opts = {}) {
	const { timeSliceMs = 3e4, deviceId = null, onTranscriptUpdate, onError } = opts;
	const [liveTranscript, setLiveTranscript] = useState("");
	const [isTranscribing, setIsTranscribing] = useState(false);
	const handleChunk = useCallback(async (blob, chunkNumber) => {
		if (!adapter?.transcribe) return;
		setIsTranscribing(true);
		try {
			const { text } = await adapter.transcribe(blob, { index: chunkNumber });
			if (text) setLiveTranscript((prev) => {
				const updated = prev ? `${prev} ${text}` : text;
				onTranscriptUpdate?.(updated);
				return updated;
			});
		} catch (err) {
			onError?.(err instanceof Error ? err.message : "transcription failed");
		} finally {
			setIsTranscribing(false);
		}
	}, [
		adapter,
		onTranscriptUpdate,
		onError
	]);
	const { isRecording, recordingTime, currentStream, startRecording, stopRecording } = useRecorder({
		onChunk: handleChunk,
		onError,
		timeSlice: timeSliceMs,
		deviceId
	});
	const { audioLevel, isSilent, bands } = useAudioAnalysis(currentStream, { isActive: isRecording });
	return {
		isRecording,
		recordingTime,
		audioLevel,
		isSilent,
		bands,
		liveTranscript,
		isTranscribing,
		startRecording: useCallback(async () => {
			setLiveTranscript("");
			await startRecording();
		}, [startRecording]),
		stopRecording: useCallback(async () => {
			await stopRecording();
		}, [stopRecording])
	};
}
export { useDictation };

//# sourceMappingURL=useDictation.js.map