import { useEffect, useRef, useState } from "react";
// src/voice/useAudioAnalysis.ts
/**
* useAudioAnalysis Hook
*
* Analiza el nivel de audio en tiempo real usando Web Audio API.
* Incluye detección de silencio y control de ganancia.
* Extraído de ConversationCapture durante refactoring incremental.
*
* @example
* const { audioLevel, isSilent } = useAudioAnalysis(stream, {
*   silenceThreshold: 5,
*   gain: 2.5,
*   isActive: isRecording
* });
*/
const AUDIO_CONFIG = {
	SILENCE_THRESHOLD: 2,
	AUDIO_GAIN: 2.5
};
/**
* Downsample raw byte frequency data (0-255 per bin, e.g. from
* `AnalyserNode.getByteFrequencyData`) into `bandCount` normalized (0..1) bands.
* Each band averages its slice of bins; the top ~25% of bins (mostly empty
* hiss) is dropped for a livelier low/mid response; `gain` lifts quiet mics and
* the result is clamped to [0,1]. Pure + exported so the band math is unit-
* tested without Web Audio.
*/
function frequencyDataToBands(data, bandCount, gain) {
	if (bandCount <= 0 || data.length === 0) return new Array(Math.max(0, bandCount)).fill(0);
	const usable = Math.floor(data.length * .75) || data.length;
	const sliceSize = Math.max(1, Math.floor(usable / bandCount));
	const bands = new Array(bandCount);
	for (let b = 0; b < bandCount; b++) {
		const start = b * sliceSize;
		let sum = 0;
		let n = 0;
		for (let i = start; i < start + sliceSize && i < usable; i++) {
			sum += data[i] ?? 0;
			n++;
		}
		const scaled = (n ? sum / n : 0) / 255 * gain;
		bands[b] = scaled > 1 ? 1 : scaled < 0 ? 0 : scaled;
	}
	return bands;
}
function useAudioAnalysis(stream, config) {
	const { silenceThreshold = AUDIO_CONFIG.SILENCE_THRESHOLD, gain = AUDIO_CONFIG.AUDIO_GAIN, isActive, bandCount = 24 } = config;
	const [audioLevel, setAudioLevel] = useState(0);
	const [bands, setBands] = useState([]);
	const analyserRef = useRef(null);
	const audioContextRef = useRef(null);
	const animationFrameRef = useRef(null);
	const isSilent = audioLevel < silenceThreshold;
	if ((!stream || !isActive) && (audioLevel !== 0 || bands.length > 0)) {
		setAudioLevel(0);
		setBands([]);
	}
	useEffect(() => {
		if (!stream || !isActive) return;
		const audioContext = new AudioContext();
		const analyser = audioContext.createAnalyser();
		const gainNode = audioContext.createGain();
		const source = audioContext.createMediaStreamSource(stream);
		gainNode.gain.value = gain;
		analyser.fftSize = 256;
		analyser.smoothingTimeConstant = .8;
		source.connect(gainNode);
		gainNode.connect(analyser);
		audioContextRef.current = audioContext;
		analyserRef.current = analyser;
		const dataArray = new Uint8Array(analyser.frequencyBinCount);
		const updateLevel = () => {
			if (!analyserRef.current) return;
			analyserRef.current.getByteFrequencyData(dataArray);
			const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
			setAudioLevel(average);
			setBands(frequencyDataToBands(dataArray, bandCount, gain));
			animationFrameRef.current = requestAnimationFrame(updateLevel);
		};
		updateLevel();
		return () => {
			if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
			if (audioContextRef.current) audioContextRef.current.close();
		};
	}, [
		stream,
		isActive,
		gain,
		silenceThreshold,
		bandCount
	]);
	return {
		audioLevel,
		isSilent,
		bands
	};
}
export { frequencyDataToBands, useAudioAnalysis };

//# sourceMappingURL=useAudioAnalysis.js.map