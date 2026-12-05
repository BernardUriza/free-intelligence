"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AUDIO_QUEUE_DEFAULTS, makeArtifactId } from "./audioArtifact.js";
import { isQueueAtCapacity } from "./durableRecordingMachine.js";
import { loadRecordRtc } from "./loadRecordRtc.js";
import { useAudioAnalysis } from "./useAudioAnalysis.js";
import { mergeWavBlobs } from "./wav.js";
// src/voice/useDurableRecording.ts
const MIC_TIMEOUT_MS = 15e3;
function useDurableRecording(opts) {
	const { store, policy = AUDIO_QUEUE_DEFAULTS, deviceId = null, onSaved, onError } = opts;
	const [artifact, setArtifact] = useState(null);
	const [recordingTime, setRecordingTime] = useState(0);
	const [currentStream, setCurrentStream] = useState(null);
	const [isAtCapacity, setIsAtCapacity] = useState(false);
	const [isStarting, setIsStarting] = useState(false);
	const [pausedPreviewBlob, setPausedPreviewBlob] = useState(null);
	const recorderRef = useRef(null);
	const streamRef = useRef(null);
	const timerRef = useRef(null);
	const startTimeRef = useRef(0);
	const pausedElapsedRef = useRef(0);
	const artifactRef = useRef(null);
	const segmentsRef = useRef([]);
	const rtcCtorRef = useRef(null);
	const pauseOpRef = useRef(Promise.resolve());
	const startingRef = useRef(false);
	const attemptRef = useRef(0);
	useEffect(() => {
		artifactRef.current = artifact;
	}, [artifact]);
	useEffect(() => {
		store.list().then((stored) => setIsAtCapacity(isQueueAtCapacity(stored, policy))).catch(() => {});
	}, [store, policy]);
	const { audioLevel, isSilent, bands } = useAudioAnalysis(currentStream, { isActive: artifact?.state === "recording" });
	const stopTimer = useCallback(() => {
		if (timerRef.current) {
			clearInterval(timerRef.current);
			timerRef.current = null;
		}
	}, []);
	const releaseStream = useCallback(() => {
		if (streamRef.current) {
			streamRef.current.getTracks().forEach((t) => t.stop());
			streamRef.current = null;
			setCurrentStream(null);
		}
	}, []);
	useEffect(() => () => {
		attemptRef.current += 1;
		stopTimer();
		const recorder = recorderRef.current;
		recorderRef.current = null;
		try {
			recorder?.stopRecording(() => {});
		} catch {}
		releaseStream();
	}, [stopTimer, releaseStream]);
	const updateArtifact = useCallback((patch) => {
		const prev = artifactRef.current;
		if (!prev) return;
		const updated = {
			...prev,
			...patch,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		artifactRef.current = updated;
		setArtifact(updated);
	}, []);
	const startNewRecorderSegment = useCallback((stream) => {
		const RecordRTC = rtcCtorRef.current;
		if (!RecordRTC) throw new Error("[useDurableRecording] RecordRTC not loaded");
		const recorder = new RecordRTC(stream, {
			type: "audio",
			recorderType: RecordRTC.StereoAudioRecorder,
			mimeType: "audio/wav",
			numberOfAudioChannels: 1,
			desiredSampRate: 16e3,
			disableLogs: true
		});
		recorder.startRecording();
		return recorder;
	}, []);
	return {
		artifact,
		recordingTime,
		pausedPreviewBlob,
		bands,
		audioLevel,
		isSilent,
		isStarting,
		startRecording: useCallback(async () => {
			if (artifact?.state === "recording" || artifact?.state === "paused") return;
			if (startingRef.current) return;
			startingRef.current = true;
			const attempt = ++attemptRef.current;
			let micTimeout;
			setIsStarting(true);
			try {
				const stored = await store.list();
				if (isQueueAtCapacity(stored, policy)) {
					setIsAtCapacity(true);
					onError?.(`Cola llena (máximo ${policy.maxItems} audios o ${Math.round(policy.maxBytes / 1024 / 1024)} MB). Transcribe o elimina audios antes de grabar.`);
					return;
				}
				const timeoutPromise = new Promise((_, reject) => {
					micTimeout = setTimeout(() => reject(/* @__PURE__ */ new Error("Permiso de micrófono expirado (15s).")), MIC_TIMEOUT_MS);
				});
				const audioConstraints = deviceId ? { deviceId: { exact: deviceId } } : true;
				const request = navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
				request.then((granted) => {
					if (attempt !== attemptRef.current) granted.getTracks().forEach((t) => t.stop());
				}).catch(() => {});
				let stream;
				try {
					stream = await Promise.race([request, timeoutPromise]);
				} catch (err) {
					attemptRef.current += 1;
					throw err;
				}
				if (attempt !== attemptRef.current) return;
				streamRef.current = stream;
				setCurrentStream(stream);
				rtcCtorRef.current = await loadRecordRtc();
				if (attempt !== attemptRef.current) return;
				segmentsRef.current = [];
				pauseOpRef.current = Promise.resolve();
				setPausedPreviewBlob(null);
				recorderRef.current = startNewRecorderSegment(stream);
				startTimeRef.current = Date.now();
				pausedElapsedRef.current = 0;
				setRecordingTime(0);
				timerRef.current = setInterval(() => {
					setRecordingTime(Math.floor((Date.now() - startTimeRef.current) / 1e3));
				}, 1e3);
				const newArtifact = {
					id: makeArtifactId(),
					mime: "audio/wav",
					size: 0,
					createdAt: (/* @__PURE__ */ new Date()).toISOString(),
					updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
					state: "recording"
				};
				setArtifact(newArtifact);
				artifactRef.current = newArtifact;
			} catch (err) {
				releaseStream();
				onError?.(err instanceof Error ? err.message : "No se pudo iniciar la grabación.");
			} finally {
				clearTimeout(micTimeout);
				startingRef.current = false;
				setIsStarting(false);
			}
		}, [
			artifact,
			store,
			policy,
			deviceId,
			onError,
			releaseStream,
			startNewRecorderSegment
		]),
		pauseRecording: useCallback(() => {
			if (artifactRef.current?.state !== "recording") return;
			stopTimer();
			pausedElapsedRef.current = Date.now() - startTimeRef.current;
			updateArtifact({
				state: "paused",
				durationMs: pausedElapsedRef.current
			});
			const recorder = recorderRef.current;
			recorderRef.current = null;
			pauseOpRef.current = new Promise((resolve) => {
				if (!recorder) {
					resolve();
					return;
				}
				recorder.stopRecording(() => {
					const segment = recorder.getBlob();
					if (segment && segment.size > 0) segmentsRef.current.push(segment);
					if (segmentsRef.current.reduce((s, b) => s + b.size, 0) > policy.maxBytesPerItem) {
						resolve();
						return;
					}
					mergeWavBlobs(segmentsRef.current).then((preview) => {
						if (artifactRef.current?.state === "paused") setPausedPreviewBlob(preview);
					}).catch(() => {}).finally(resolve);
				});
			});
		}, [
			stopTimer,
			updateArtifact,
			policy
		]),
		resumeRecording: useCallback(() => {
			if (artifactRef.current?.state !== "paused") return;
			setPausedPreviewBlob(null);
			startTimeRef.current = Date.now() - pausedElapsedRef.current;
			timerRef.current = setInterval(() => {
				setRecordingTime(Math.floor((Date.now() - startTimeRef.current) / 1e3));
			}, 1e3);
			updateArtifact({ state: "recording" });
			pauseOpRef.current.then(() => {
				if (artifactRef.current?.state !== "recording") return;
				const stream = streamRef.current;
				if (!stream) return;
				try {
					recorderRef.current = startNewRecorderSegment(stream);
				} catch (err) {
					updateArtifact({
						state: "failed",
						errorMessage: err instanceof Error ? err.message : "No se pudo reanudar la grabación."
					});
				}
			});
		}, [updateArtifact, startNewRecorderSegment]),
		stopRecording: useCallback(async () => {
			const current = artifactRef.current;
			if (current?.state !== "recording" && current?.state !== "paused") return null;
			stopTimer();
			const durationMs = current.state === "paused" ? pausedElapsedRef.current : Date.now() - startTimeRef.current;
			updateArtifact({ state: "stopping" });
			setPausedPreviewBlob(null);
			await pauseOpRef.current;
			const recorder = recorderRef.current;
			recorderRef.current = null;
			if (recorder) {
				await new Promise((resolve) => recorder.stopRecording(resolve));
				const segment = recorder.getBlob();
				if (segment && segment.size > 0) segmentsRef.current.push(segment);
			}
			releaseStream();
			const segments = segmentsRef.current;
			segmentsRef.current = [];
			let blob = null;
			if (segments.length > 0) try {
				blob = await mergeWavBlobs(segments);
			} catch {
				blob = null;
			}
			if (!blob || blob.size === 0) {
				updateArtifact({
					state: "failed",
					errorMessage: "Grabación vacía."
				});
				return null;
			}
			if (blob.size > policy.maxBytesPerItem) {
				updateArtifact({
					state: "failed",
					errorMessage: `Audio demasiado grande (${Math.round(blob.size / 1024 / 1024)} MB, máximo ${Math.round(policy.maxBytesPerItem / 1024 / 1024)} MB).`
				});
				return null;
			}
			const finalArtifact = {
				...current,
				size: blob.size,
				durationMs,
				state: "queued",
				updatedAt: (/* @__PURE__ */ new Date()).toISOString()
			};
			updateArtifact({
				size: blob.size,
				durationMs,
				state: "queued"
			});
			try {
				await store.put({
					...finalArtifact,
					blob
				});
				onSaved?.(finalArtifact);
				setIsAtCapacity(false);
				return finalArtifact;
			} catch (err) {
				const msg = err instanceof Error ? err.message : "Error al guardar audio.";
				updateArtifact({
					state: "failed",
					errorMessage: msg
				});
				onError?.(msg);
				return null;
			}
		}, [
			store,
			policy,
			releaseStream,
			stopTimer,
			updateArtifact,
			onSaved,
			onError
		]),
		cancelRecording: useCallback(() => {
			stopTimer();
			releaseStream();
			if (recorderRef.current) {
				try {
					recorderRef.current.stopRecording(() => {});
				} catch {}
				recorderRef.current = null;
			}
			segmentsRef.current = [];
			setPausedPreviewBlob(null);
			setArtifact(null);
			artifactRef.current = null;
			setRecordingTime(0);
		}, [stopTimer, releaseStream]),
		isAtCapacity
	};
}
export { useDurableRecording };

//# sourceMappingURL=useDurableRecording.js.map