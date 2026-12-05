import { ResonanceCallEvent, ResonanceCallState } from "./resonanceCallMachine.js";
import { ResonanceVadConfig } from "./resonanceVadGate.js";
import { AudioCueAssets } from "./createAudioCuePlayer.js";
export interface ResonanceCallAdapters {
  /** Open the mic stream (useDurableRecording.startRecording). */
  openMic: () => void | Promise<void>;
  /** Close the mic stream (useDurableRecording.stopRecording). */
  closeMic: () => void | Promise<void>;
  /** Stop the current segment and push it to STT; resolve with transcript text. */
  beginTranscribe: () => Promise<string>;
  /** Run the agent over the (already-appended) client-sent history; resolve with assistant text. */
  invokeAgent: () => Promise<string>;
  /** Synthesize + play the assistant text (useVoice.generateAudio + playback). */
  speak: (text: string) => void | Promise<void>;
  /** Cut TTS playback immediately (useVoice.close) — barge-in. */
  stopSpeaking: () => void;
  /** Append the user transcript to the client-sent history before invokeAgent. */
  appendUserMessage: (text: string) => void;
  /**
   * A phase failed. Without this the loop's only output was a `console.warn`, so
   * an unreachable STT/TTS looked exactly like a silent model — the consumer had
   * no way to tell the caller anything. `fatal` distinguishes a hangup (mic) from
   * a turn the loop retries.
   */
  onError?: (phase: ResonanceErrorPhase, error: unknown, fatal: boolean) => void;
}
/** The phase a {@link ResonanceCallAdapters.onError} report comes from. */
export type ResonanceErrorPhase = 'mic' | 'stt' | 'agent' | 'tts' | 'duration';
export interface ResonanceSilencePolicy {
  endOfSpeechMs: number;
  autoResumeMs: number;
}
export interface ResonanceSleepPolicy {
  enabled: boolean;
  idleHangupMs: number;
  /**
   * Wall-clock ceiling for ONE call, armed at `startCall` and independent of
   * state. `idleHangupMs` is not a ceiling: it only arms in `silence_hold`, so a
   * caller who keeps talking is never hung up. A hands-free call is orders of
   * magnitude more STT/TTS volume than a one-shot turn, and voice upstreams are
   * provisioned in requests-per-minute — one unbounded call can starve every
   * other consumer sharing them. 0 disables the ceiling.
   */
  maxCallMs: number;
}
export interface ResonanceBargeInPolicy {
  enabled: boolean;
}
export interface UseResonanceCallLoopParams {
  enabled: boolean;
  adapters: ResonanceCallAdapters;
  /**
   * Read the CURRENT input level (0-255 analyser average). Polled on a stable
   * 50ms timer by the robust VAD gate — not a re-render-driven boolean, which
   * was the source of the frozen-loop flakiness.
   */
  getAudioLevel: () => number;
  /** Hysteresis + timing thresholds for the VAD gate. */
  vadConfig?: ResonanceVadConfig;
  silencePolicy?: ResonanceSilencePolicy;
  sleepPolicy?: ResonanceSleepPolicy;
  bargeInPolicy?: ResonanceBargeInPolicy;
  /** Audio cues (thinking loop / crystalline / ready). Off unless enabled + assets given. */
  audioCues?: {
    enabled: boolean;
    assets: AudioCueAssets;
    volume?: number;
  };
  /** Expose window.__RESONANCE_EVENTS__ for the screenless E2E harness. */
  debug?: boolean;
  onEvent?: (event: ResonanceCallEvent, state: ResonanceCallState) => void;
}
export interface UseResonanceCallLoopReturn {
  state: ResonanceCallState;
  isActive: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  isThinking: boolean;
  lastTranscript?: string;
  lastAssistantText?: string;
  startCall: () => Promise<void>;
  endCall: () => void;
  interrupt: () => void;
}
interface ResonanceEventRecord {
  type: ResonanceCallEvent | 'stt.completed' | 'assistant.text';
  state: ResonanceCallState;
  transcript?: string;
  text?: string;
  timestamp: number;
}
declare global {
  interface Window {
    __RESONANCE_EVENTS__?: ResonanceEventRecord[];
  }
}
export declare function useResonanceCallLoop(params: UseResonanceCallLoopParams): UseResonanceCallLoopReturn;
export {};