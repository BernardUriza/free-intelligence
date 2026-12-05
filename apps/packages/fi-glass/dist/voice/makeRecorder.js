import { loadRecordRtc } from "./loadRecordRtc.js";
// src/voice/makeRecorder.ts
/**
* Create audio recorder with chunk support using RecordRTC.
*
* Uses stop/start loop pattern:
* 1. Record for N seconds
* 2. Stop recording → generates complete file with headers
* 3. Get blob → chunk has all headers (EBML/WAV)
* 4. Start new recording → next chunk also complete
*
* @param stream MediaStream from getUserMedia
* @param onChunk Callback for each chunk (timeslice interval)
* @param opts Recording options
* @returns Recorder instance
* @throws Error if RecordRTC import fails
*/
async function makeRecorder(stream, onChunk, opts) {
	const timeSlice = opts?.timeSlice;
	const channels = opts?.channels ?? 1;
	const RecordRTC = await loadRecordRtc();
	const mimeType = "audio/wav";
	let currentRecorder = null;
	let loopTimer = null;
	let isActive = false;
	const createRecorder = () => {
		return new RecordRTC(stream, {
			type: "audio",
			recorderType: RecordRTC.StereoAudioRecorder,
			mimeType,
			numberOfAudioChannels: channels,
			desiredSampRate: opts?.sampleRate ?? 16e3,
			disableLogs: true
		});
	};
	const startLoop = async () => {
		if (!isActive) return;
		const recorder = createRecorder();
		currentRecorder = recorder;
		recorder.startRecording();
		if (timeSlice && timeSlice > 0) loopTimer = setTimeout(async () => {
			if (currentRecorder !== recorder || !isActive) return;
			recorder.stopRecording(() => {
				if (!isActive) return;
				const blob = recorder.getBlob();
				if (blob && blob.size > 0) onChunk(blob);
				if (isActive) startLoop();
			});
		}, timeSlice);
	};
	return {
		start: () => {
			isActive = true;
			startLoop();
		},
		stop: () => new Promise((resolve) => {
			isActive = false;
			if (loopTimer) {
				clearTimeout(loopTimer);
				loopTimer = null;
			}
			const recorder = currentRecorder;
			if (recorder) recorder.stopRecording(() => resolve(recorder.getBlob()));
			else resolve(new Blob([], { type: mimeType }));
		}),
		kind: "recordrtc"
	};
}
export { makeRecorder };

//# sourceMappingURL=makeRecorder.js.map