"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLatestRef } from "../shell/useLatestRef.js";
import { createResonanceCallController } from "./resonanceCallController.js";
import { DEFAULT_VAD_CONFIG, createResonanceVadGate } from "./resonanceVadGate.js";
import { createResonanceCueController } from "./resonanceCueController.js";
import { createAudioCuePlayer } from "./createAudioCuePlayer.js";
// src/voice/useResonanceCallLoop.ts
/**
* useResonanceCallLoop — the thin React wrapper that turns the verified, headless
* resonanceCallController into a live hands-free voice call by binding the real
* adapters (mic + VAD + STT + composer + TTS) and the silence/auto-resume/sleep
* timers to it.
*
* All turn-taking logic lives in resonanceCallController (vitest-verified). This
* hook only owns the side of the contract that needs the browser: edge-detecting
* speech/silence from the live VAD levels, debouncing end-of-speech, arming the
* auto-resume and sleep timers, and exposing window.__RESONANCE_EVENTS__ for the
* screenless E2E harness. RESONANCE is the voice channel an elemento speaks
* through; og118 mounts it always-on with a one-shot composer fallback.
* See .claude/backlog/og118-resonance-voice-mode.md.
*/
const DEFAULT_SILENCE = {
	endOfSpeechMs: 900,
	autoResumeMs: 1200
};
const DEFAULT_SLEEP = {
	enabled: true,
	idleHangupMs: 3e5,
	maxCallMs: 6e5
};
const DEFAULT_BARGE_IN = { enabled: true };
function useResonanceCallLoop(params) {
	const { enabled, adapters, getAudioLevel, vadConfig = DEFAULT_VAD_CONFIG, silencePolicy = DEFAULT_SILENCE, sleepPolicy = DEFAULT_SLEEP, bargeInPolicy = DEFAULT_BARGE_IN, audioCues, debug = false, onEvent } = params;
	const getAudioLevelRef = useRef(getAudioLevel);
	getAudioLevelRef.current = getAudioLevel;
	const cueEnabled = audioCues?.enabled ?? false;
	const cuePlayer = useMemo(() => cueEnabled && audioCues ? createAudioCuePlayer(audioCues.assets, { volume: audioCues.volume }) : null, [
		cueEnabled,
		audioCues?.assets.thinking,
		audioCues?.assets.crystalline,
		audioCues?.assets.ready,
		audioCues?.volume
	]);
	const cueController = useMemo(() => cuePlayer ? createResonanceCueController(cuePlayer) : null, [cuePlayer]);
	const cueApplyRef = useRef(void 0);
	cueApplyRef.current = cueController?.applyTransition;
	const cueSeqRef = useRef(0);
	useEffect(() => {
		cuePlayer?.preload();
	}, [cuePlayer]);
	useEffect(() => () => {
		cuePlayer?.dispose();
	}, [cuePlayer]);
	const [state, setState] = useState("idle");
	const [lastTranscript, setLastTranscript] = useState();
	const [lastAssistantText, setLastAssistantText] = useState();
	const adaptersRef = useRef(adapters);
	adaptersRef.current = adapters;
	const onEventRef = useLatestRef(onEvent);
	const pushDebug = useCallback((record) => {
		if (!debug || typeof window === "undefined") return;
		(window.__RESONANCE_EVENTS__ ||= []).push(record);
	}, [debug]);
	const controller = useMemo(() => {
		const recover = (phase, e) => {
			pushDebug({
				type: `error.${phase}`,
				state: "idle",
				timestamp: Date.now()
			});
			console.warn(`[resonance] ${phase} failed, recovering`, e);
			adaptersRef.current.onError?.(phase, e, false);
			ctrl.failRecoverable();
		};
		const ctrl = createResonanceCallController({
			openMic: () => {
				Promise.resolve(adaptersRef.current.openMic()).catch((e) => {
					console.warn("[resonance] mic failed, hanging up", e);
					adaptersRef.current.onError?.("mic", e, true);
					ctrl.failFatal();
				});
			},
			beginTranscribe: () => {
				Promise.resolve(adaptersRef.current.beginTranscribe()).then((transcript) => {
					if (!transcript) {
						ctrl.failRecoverable();
						return;
					}
					setLastTranscript(transcript);
					adaptersRef.current.appendUserMessage(transcript);
					pushDebug({
						type: "stt.completed",
						state: "transcribing",
						transcript,
						timestamp: Date.now()
					});
					ctrl.sttCompleted(transcript);
				}).catch((e) => recover("stt", e));
			},
			invokeAgent: () => {
				Promise.resolve(adaptersRef.current.invokeAgent()).then((text) => {
					if (!text) {
						ctrl.failRecoverable();
						return;
					}
					setLastAssistantText(text);
					pushDebug({
						type: "assistant.text",
						state: "thinking",
						text,
						timestamp: Date.now()
					});
					ctrl.assistantTurnReady(text);
				}).catch((e) => recover("agent", e));
			},
			speak: () => {
				const text = ctrl.lastAssistantText() ?? "";
				Promise.resolve(adaptersRef.current.speak(text)).then(() => {
					if (ctrl.state() === "speaking") ctrl.ttsCompleted();
				}).catch((e) => recover("tts", e));
			},
			stopSpeaking: () => {
				try {
					adaptersRef.current.stopSpeaking();
				} catch {}
			},
			holdSilence: () => {},
			fadeAndHangup: () => {
				adaptersRef.current.closeMic();
			},
			endCall: () => {
				adaptersRef.current.closeMic();
			}
		}, {
			onState: (s) => setState(s),
			onEvent: (event, s) => {
				cueApplyRef.current?.({
					previousState: ctrl.state(),
					nextState: s,
					event
				}, String(cueSeqRef.current++));
				pushDebug({
					type: event,
					state: s,
					timestamp: Date.now()
				});
				onEventRef.current?.(event, s);
			}
		});
		return ctrl;
	}, [pushDebug, onEventRef]);
	const stateRef = useRef(state);
	stateRef.current = state;
	const gate = useMemo(() => createResonanceVadGate(vadConfig), [vadConfig]);
	useEffect(() => {
		if (!enabled) return void 0;
		const id = setInterval(() => {
			const s = stateRef.current;
			const mode = s === "listening" || s === "silence_hold" ? "detect" : s === "speaking" && bargeInPolicy.enabled ? "barge" : "idle";
			const ev = gate.tick(getAudioLevelRef.current(), performance.now(), mode);
			if (ev === "speech_start") controller.userSpeechStarted();
			else if (ev === "speech_end") controller.userSpeechEnded();
			else if (ev === "barge_in") controller.interrupt();
		}, 50);
		return () => {
			clearInterval(id);
			gate.reset();
		};
	}, [
		enabled,
		gate,
		controller,
		bargeInPolicy
	]);
	const autoResumeTimer = useRef(void 0);
	const sleepTimer = useRef(void 0);
	const callTimer = useRef(void 0);
	const clearTimer = (t) => {
		if (t.current) {
			clearTimeout(t.current);
			t.current = void 0;
		}
	};
	useEffect(() => {
		if (!enabled) return void 0;
		if (state === "silence_hold") {
			if (!autoResumeTimer.current) autoResumeTimer.current = setTimeout(() => {
				autoResumeTimer.current = void 0;
				controller.silenceResume();
			}, silencePolicy.autoResumeMs);
			if (sleepPolicy.enabled && !sleepTimer.current) sleepTimer.current = setTimeout(() => {
				sleepTimer.current = void 0;
				controller.sleepDecay();
				controller.endCall();
			}, sleepPolicy.idleHangupMs);
		} else {
			clearTimer(autoResumeTimer);
			clearTimer(sleepTimer);
		}
	}, [
		enabled,
		state,
		controller,
		silencePolicy,
		sleepPolicy
	]);
	useEffect(() => () => {
		clearTimer(autoResumeTimer);
		clearTimer(sleepTimer);
		clearTimer(callTimer);
	}, []);
	const startCall = useCallback(async () => {
		if (!enabled) return;
		if (debug && typeof window !== "undefined") window.__RESONANCE_EVENTS__ = [];
		gate.reset();
		cueController?.reset();
		cuePlayer?.resume();
		clearTimer(callTimer);
		if (sleepPolicy.maxCallMs > 0) callTimer.current = setTimeout(() => {
			callTimer.current = void 0;
			adaptersRef.current.onError?.("duration", /* @__PURE__ */ new Error(`La llamada alcanzó su límite de ${Math.round(sleepPolicy.maxCallMs / 6e4)} minutos.`), true);
			controller.endCall();
		}, sleepPolicy.maxCallMs);
		controller.startCall();
	}, [
		enabled,
		debug,
		controller,
		gate,
		cueController,
		cuePlayer,
		sleepPolicy
	]);
	const endCall = useCallback(() => {
		clearTimer(callTimer);
		controller.endCall();
	}, [controller]);
	const interrupt = useCallback(() => {
		controller.interrupt();
	}, [controller]);
	return {
		state,
		isActive: state !== "idle" && state !== "ended",
		isListening: state === "listening",
		isSpeaking: state === "speaking",
		isThinking: state === "thinking" || state === "transcribing",
		lastTranscript,
		lastAssistantText,
		startCall,
		endCall,
		interrupt
	};
}
export { useResonanceCallLoop };

//# sourceMappingURL=useResonanceCallLoop.js.map