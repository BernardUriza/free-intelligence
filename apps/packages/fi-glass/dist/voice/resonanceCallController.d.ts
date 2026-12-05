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
import { ResonanceCallEvent, ResonanceCallState } from "./resonanceCallMachine.js";
import { ResonanceDriver } from "./resonanceEffects.js";
export interface ResonanceControllerHooks {
  onState?: (state: ResonanceCallState) => void;
  onEvent?: (event: ResonanceCallEvent, state: ResonanceCallState) => void;
}
export interface ResonanceCallController {
  state: () => ResonanceCallState;
  lastTranscript: () => string | undefined;
  lastAssistantText: () => string | undefined;
  events: () => ResonanceCallEvent[];
  send: (event: ResonanceCallEvent) => ResonanceCallState;
  startCall: () => void;
  micOpened: () => void;
  userSpeechStarted: () => void;
  userSpeechEnded: () => void;
  sttCompleted: (transcript: string) => void;
  assistantTurnReady: (text: string) => void;
  ttsCompleted: () => void;
  ttsInterrupted: () => void;
  silenceDetected: () => void;
  silenceResume: () => void;
  sleepDecay: () => void;
  /** Barge-in helper: cut TTS, then re-open for the user's new turn. */
  interrupt: () => void;
  /** A recoverable adapter failure (STT/agent/TTS) — drop back to listening. */
  failRecoverable: () => void;
  /** A fatal adapter failure (mic lost) — hang up the call. */
  failFatal: () => void;
  endCall: () => void;
}
export declare function createResonanceCallController(driver: ResonanceDriver, hooks?: ResonanceControllerHooks): ResonanceCallController;