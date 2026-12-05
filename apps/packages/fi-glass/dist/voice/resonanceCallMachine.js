// src/voice/resonanceCallMachine.ts
const RESONANCE_INITIAL_STATE = "idle";
const TRANSITIONS = {
	idle: { "call.started": "listening" },
	listening: {
		"mic.opened": "listening",
		"user.speech.started": "listening",
		"user.speech.ended": "transcribing",
		"silence.detected": "silence_hold"
	},
	transcribing: { "stt.completed": "thinking" },
	thinking: { "assistant.speech.started": "speaking" },
	speaking: {
		"user.speech.started": "interrupted",
		"assistant.speech.completed": "silence_hold"
	},
	interrupted: { "assistant.speech.interrupted": "listening" },
	silence_hold: {
		"silence.resume": "listening",
		"sleep.decay.started": "sleep_decay"
	},
	sleep_decay: { "silence.resume": "listening" },
	ended: {}
};
function isTerminal(state) {
	return state === "ended";
}
function resonanceCallReducer(state, event) {
	if (isTerminal(state)) return state;
	if (event === "call.ended") return "ended";
	if (event === "error.fatal") return "ended";
	if (event === "error.recoverable") return state === "idle" ? "idle" : "listening";
	return TRANSITIONS[state][event] ?? state;
}
export { RESONANCE_INITIAL_STATE, isTerminal, resonanceCallReducer };

//# sourceMappingURL=resonanceCallMachine.js.map