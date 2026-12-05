// src/voice/resonanceVadGate.ts
const DEFAULT_VAD_CONFIG = {
	speechOnThreshold: 24,
	speechOffThreshold: 13,
	minSpeechMs: 180,
	endSilenceMs: 850,
	maxTurnMs: 2e4
};
function createResonanceVadGate(config = DEFAULT_VAD_CONFIG) {
	const { speechOnThreshold, speechOffThreshold, minSpeechMs, endSilenceMs, maxTurnMs } = config;
	let inSpeech = false;
	let candidateStartedAt = null;
	let speechStartedAt = 0;
	let lastVoiceAt = 0;
	let bargeLatched = false;
	function reset() {
		inSpeech = false;
		candidateStartedAt = null;
		speechStartedAt = 0;
		lastVoiceAt = 0;
		bargeLatched = false;
	}
	function tick(level, nowMs, mode) {
		if (mode === "idle") {
			reset();
			return null;
		}
		const aboveOn = level >= speechOnThreshold;
		if (mode === "barge") {
			if (level <= speechOffThreshold) {
				bargeLatched = false;
				candidateStartedAt = null;
				return null;
			}
			if (bargeLatched) return null;
			if (aboveOn) {
				candidateStartedAt ??= nowMs;
				if (nowMs - candidateStartedAt >= minSpeechMs) {
					candidateStartedAt = null;
					bargeLatched = true;
					return "barge_in";
				}
			}
			return null;
		}
		const belowOff = level <= speechOffThreshold;
		if (!inSpeech) {
			if (aboveOn) {
				candidateStartedAt ??= nowMs;
				if (nowMs - candidateStartedAt >= minSpeechMs) {
					inSpeech = true;
					speechStartedAt = nowMs;
					lastVoiceAt = nowMs;
					candidateStartedAt = null;
					return "speech_start";
				}
			} else candidateStartedAt = null;
			return null;
		}
		if (level > speechOffThreshold) lastVoiceAt = nowMs;
		if (nowMs - speechStartedAt >= maxTurnMs) {
			inSpeech = false;
			candidateStartedAt = null;
			return "speech_end";
		}
		if (belowOff && nowMs - lastVoiceAt >= endSilenceMs) {
			inSpeech = false;
			candidateStartedAt = null;
			return "speech_end";
		}
		return null;
	}
	return {
		tick,
		reset
	};
}
export { DEFAULT_VAD_CONFIG, createResonanceVadGate };

//# sourceMappingURL=resonanceVadGate.js.map