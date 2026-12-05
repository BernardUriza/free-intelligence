import { useCallback, useRef, useState } from "react";
import { makeRecorder } from "./makeRecorder.js";
// src/voice/useRecorder.ts
/**
* useRecorder Hook
*
* Maneja la grabación de audio con arquitectura dual recorder:
* - Chunked recorder: Para transcripción en tiempo real (chunks de 3s)
* - Continuous recorder: Para audio completo sin chunks (playback final)
*
* Extraído de ConversationCapture durante refactoring incremental.
*
* @example
* const { isRecording, recordingTime, startRecording, stopRecording, fullAudioBlob, currentStream } =
*   useRecorder({
*     onChunk: async (blob, chunkNumber) => {
*       // Process chunk (upload, transcribe, etc.)
*     },
*     onError: (error) => console.error(error)
*   });
*/
const log = {
	error: (_m, _meta) => {},
	warn: (_m, _meta) => {}
};
function useRecorder(config) {
	const { onChunk, onError, timeSlice = 3e3, sampleRate = 16e3, channels = 1, externalStream = null, deviceId = null } = config;
	const [isRecording, setIsRecording] = useState(false);
	const [recordingTime, setRecordingTime] = useState(0);
	const [fullAudioBlob, setFullAudioBlob] = useState(null);
	const [fullAudioUrl, setFullAudioUrl] = useState(null);
	const [currentStream, setCurrentStream] = useState(null);
	const recorderRef = useRef(null);
	const continuousRecorderRef = useRef(null);
	const currentStreamRef = useRef(null);
	const recordingTimerRef = useRef(null);
	const fullAudioUrlRef = useRef(null);
	const chunkNumberRef = useRef(0);
	return {
		isRecording,
		recordingTime,
		currentStream,
		fullAudioBlob,
		fullAudioUrl,
		startRecording: useCallback(async () => {
			try {
				chunkNumberRef.current = 0;
				setRecordingTime(0);
				setFullAudioBlob(null);
				if (fullAudioUrlRef.current) {
					URL.revokeObjectURL(fullAudioUrlRef.current);
					fullAudioUrlRef.current = null;
					setFullAudioUrl(null);
				}
				let stream;
				if (externalStream) stream = externalStream;
				else try {
					const timeoutMs = 15e3;
					const timeoutPromise = new Promise((_, reject) => {
						setTimeout(() => {
							reject(/* @__PURE__ */ new Error("Microphone permission timeout (15s). Check: 1) macOS System Preferences → Privacy → Microphone has your browser enabled, 2) Restart browser after granting permission"));
						}, timeoutMs);
					});
					const audioConstraints = deviceId ? { deviceId: { exact: deviceId } } : true;
					stream = await Promise.race([navigator.mediaDevices.getUserMedia({ audio: audioConstraints }), timeoutPromise]);
				} catch (micError) {
					log.error("Microphone access failed", { error: String(micError) });
					throw micError;
				}
				currentStreamRef.current = stream;
				setCurrentStream(stream);
				const chunkedRecorder = await makeRecorder(stream, async (blob) => {
					const chunkNumber = chunkNumberRef.current++;
					await onChunk(blob, chunkNumber);
				}, {
					timeSlice,
					sampleRate,
					channels
				});
				recorderRef.current = chunkedRecorder;
				chunkedRecorder.start();
				const continuousRecorder = await makeRecorder(stream, () => {}, {
					sampleRate,
					channels
				});
				continuousRecorderRef.current = continuousRecorder;
				continuousRecorder.start();
				setIsRecording(true);
				recordingTimerRef.current = setInterval(() => {
					setRecordingTime((prev) => prev + 1);
				}, 1e3);
			} catch (err) {
				const errorMessage = err instanceof Error ? err.message : "No se pudo acceder al micrófono. Por favor, verifica los permisos.";
				log.error("Start failed", { error: String(err) });
				if (onError) onError(errorMessage);
			}
		}, [
			onChunk,
			onError,
			timeSlice,
			sampleRate,
			channels,
			externalStream,
			deviceId
		]),
		stopRecording: useCallback(async () => {
			try {
				if (recordingTimerRef.current) {
					clearInterval(recordingTimerRef.current);
					recordingTimerRef.current = null;
				}
				setIsRecording(false);
				if (currentStreamRef.current) {
					currentStreamRef.current.getTracks().forEach((track) => {
						track.stop();
					});
					currentStreamRef.current = null;
					setCurrentStream(null);
				}
				let fullBlob = null;
				if (continuousRecorderRef.current) {
					try {
						fullBlob = await continuousRecorderRef.current.stop();
						if (fullBlob && fullBlob.size > 0) {
							if (fullAudioUrlRef.current) URL.revokeObjectURL(fullAudioUrlRef.current);
							const audioUrl = URL.createObjectURL(fullBlob);
							fullAudioUrlRef.current = audioUrl;
							setFullAudioUrl(audioUrl);
							setFullAudioBlob(fullBlob);
						}
					} catch (err) {
						log.warn("Continuous recorder stop error (non-critical)", { error: String(err) });
					}
					continuousRecorderRef.current = null;
				}
				if (recorderRef.current) {
					try {
						const lastChunk = await recorderRef.current.stop();
						if (lastChunk && lastChunk.size > 0) {
							const finalChunkNumber = chunkNumberRef.current++;
							try {
								const result = onChunk(lastChunk, finalChunkNumber);
								if (result instanceof Promise) result.catch((err) => {
									log.error("Final chunk processing failed", { error: String(err) });
								});
							} catch (err) {
								log.error("Final chunk processing failed", { error: String(err) });
							}
						}
					} catch (err) {
						log.warn("Chunked recorder stop error (non-critical)", { error: String(err) });
					}
					recorderRef.current = null;
				}
				return fullBlob;
			} catch (err) {
				log.error("Stop failed", { error: String(err) });
				if (currentStreamRef.current) {
					currentStreamRef.current.getTracks().forEach((track) => track.stop());
					currentStreamRef.current = null;
					setCurrentStream(null);
				}
				setIsRecording(false);
				if (onError) onError(err instanceof Error ? err.message : "Error al detener grabación");
				return null;
			}
		}, [onChunk, onError])
	};
}
export { useRecorder };

//# sourceMappingURL=useRecorder.js.map