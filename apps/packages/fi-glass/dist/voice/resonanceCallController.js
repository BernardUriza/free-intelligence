import { RESONANCE_INITIAL_STATE, isTerminal, resonanceCallReducer } from "./resonanceCallMachine.js";
import { dispatchEffect, effectForState } from "./resonanceEffects.js";
// src/voice/resonanceCallController.ts
/**
* resonanceCallController — the framework-agnostic heart of useResonanceCallLoop.
*
* Holds the resonanceCallMachine state, and on every CHANGED state dispatches the
* single effectForState to the injected ResonanceDriver. External signals (mic
* opened, end-of-speech silence, STT transcript, assistant text, TTS completed,
* barge-in) enter through named methods that map to FSM events. No React, no
* audio I/O — so the full turn-taking contract is verifiable with vitest + a mock
* driver, exactly as the coagent's contract requires. useResonanceCallLoop is a
* thin React wrapper that binds the real adapters to this controller.
*/
function createResonanceCallController(driver, hooks = {}) {
	let state = RESONANCE_INITIAL_STATE;
	let transcript;
	let assistantText;
	const log = [];
	function send(event) {
		const next = resonanceCallReducer(state, event);
		log.push(event);
		hooks.onEvent?.(event, next);
		if (next !== state) {
			state = next;
			hooks.onState?.(state);
			dispatchEffect(effectForState(state), driver);
		}
		return state;
	}
	return {
		state: () => state,
		lastTranscript: () => transcript,
		lastAssistantText: () => assistantText,
		events: () => [...log],
		send,
		startCall: () => {
			state = RESONANCE_INITIAL_STATE;
			transcript = void 0;
			assistantText = void 0;
			log.length = 0;
			send("call.started");
		},
		micOpened: () => {
			send("mic.opened");
		},
		userSpeechStarted: () => {
			send("user.speech.started");
		},
		userSpeechEnded: () => {
			send("user.speech.ended");
		},
		sttCompleted: (t) => {
			transcript = t;
			send("stt.completed");
		},
		assistantTurnReady: (text) => {
			assistantText = text;
			send("assistant.speech.started");
		},
		ttsCompleted: () => {
			send("assistant.speech.completed");
		},
		ttsInterrupted: () => {
			send("assistant.speech.interrupted");
		},
		silenceDetected: () => {
			send("silence.detected");
		},
		silenceResume: () => {
			send("silence.resume");
		},
		sleepDecay: () => {
			send("sleep.decay.started");
		},
		interrupt: () => {
			if (state !== "speaking") return;
			send("user.speech.started");
			send("assistant.speech.interrupted");
		},
		failRecoverable: () => {
			if (!isTerminal(state) && state !== "idle") send("error.recoverable");
		},
		failFatal: () => {
			if (!isTerminal(state)) send("error.fatal");
		},
		endCall: () => {
			if (!isTerminal(state)) send("call.ended");
		}
	};
}
export { createResonanceCallController };

//# sourceMappingURL=resonanceCallController.js.map