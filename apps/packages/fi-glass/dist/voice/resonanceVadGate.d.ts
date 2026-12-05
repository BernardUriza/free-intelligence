/**
 * resonanceVadGate — a pure, time-driven voice-activity detector for RESONANCE.
 *
 * The first VAD attempt closed end-of-speech off a React effect watching a
 * derived `isSilent` boolean — it flaked, because re-renders are not a reliable
 * clock and a single threshold has no hysteresis. This gate instead takes the
 * CURRENT audio level + a monotonic timestamp on every tick (the React layer
 * drives it from a setInterval reading an audioLevel ref) and decides with
 * two-threshold hysteresis + minimum durations. No React, no audio I/O — so the
 * timing contract is verifiable with an injected clock + level. audioLevel is the
 * 0-255 analyser average (see useAudioAnalysis).
 */
export interface ResonanceVadConfig {
  /** Level (0-255) to DECLARE speech onset — high, to reject noise. */
  speechOnThreshold: number;
  /** Level (0-255) below which counts as silence — low, the hysteresis floor. */
  speechOffThreshold: number;
  /** Sustained-above-on time before emitting speech_start (debounce). */
  minSpeechMs: number;
  /** Sustained-below-off time after last voice before emitting speech_end. */
  endSilenceMs: number;
  /** Hard cap on a single user turn; forces speech_end. */
  maxTurnMs: number;
}
export declare const DEFAULT_VAD_CONFIG: ResonanceVadConfig;
/** What the gate is allowed to detect this tick, derived from the call state. */
export type ResonanceVadMode = 'detect' | 'barge' | 'idle';
export type ResonanceVadEvent = 'speech_start' | 'speech_end' | 'barge_in' | null;
export interface ResonanceVadGate {
  /** Feed the current level + monotonic now (ms). Returns one event or null. */
  tick: (level: number, nowMs: number, mode: ResonanceVadMode) => ResonanceVadEvent;
  reset: () => void;
}
export declare function createResonanceVadGate(config?: ResonanceVadConfig): ResonanceVadGate;