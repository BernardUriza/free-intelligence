// src/voice/resonanceEffects.ts
const STATE_EFFECT = {
	idle: null,
	listening: { type: "open_mic" },
	transcribing: { type: "begin_transcribe" },
	thinking: { type: "invoke_agent" },
	speaking: { type: "speak" },
	interrupted: { type: "stop_speaking" },
	silence_hold: { type: "hold_silence" },
	sleep_decay: { type: "fade_and_hangup" },
	ended: { type: "end_call" }
};
/**
* The single effect to run on entering `state`, or null when the state needs no
* adapter action (idle). Only fire when the state actually CHANGED — re-entering
* the same state must not re-dispatch (the hook guards on prev !== next).
*/
function effectForState(state) {
	return STATE_EFFECT[state];
}
/** Dispatch one effect to the driver. Returns true when an effect ran. */
function dispatchEffect(effect, driver) {
	switch (effect?.type) {
		case "open_mic":
			driver.openMic();
			return true;
		case "begin_transcribe":
			driver.beginTranscribe();
			return true;
		case "invoke_agent":
			driver.invokeAgent();
			return true;
		case "speak":
			driver.speak();
			return true;
		case "stop_speaking":
			driver.stopSpeaking();
			return true;
		case "hold_silence":
			driver.holdSilence();
			return true;
		case "fade_and_hangup":
			driver.fadeAndHangup();
			return true;
		case "end_call":
			driver.endCall();
			return true;
		default: return false;
	}
}
export { dispatchEffect, effectForState };

//# sourceMappingURL=resonanceEffects.js.map