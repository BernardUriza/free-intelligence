/**
 * resonanceCallMachine — the headless turn-taking core of RESONANCE, fi-glass's
 * hands-free continuous voice-call mode.
 *
 * A pure (state, event) -> state reducer with zero adapter, React, or transport
 * dependency. The useResonanceCallLoop hook drives it from real TTS/STT adapters;
 * this module only governs which turn-state is legal next. Keeping the machine
 * pure is what makes the four canonical flows — happy path, barge-in, auto-resume,
 * sleep hangup — verifiable without mocking audio I/O.
 *
 * RESONANCE is the voice CHANNEL through which any elemento (persona) speaks; it is
 * not an elemento itself. See .claude/backlog/og118-resonance-voice-mode.md.
 */
export type ResonanceCallState = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking' | 'interrupted' | 'silence_hold' | 'sleep_decay' | 'ended';
export type ResonanceCallEvent = 'call.started' | 'mic.opened' | 'user.speech.started' | 'user.speech.ended' | 'stt.completed' | 'assistant.speech.started' | 'assistant.speech.interrupted' | 'assistant.speech.completed' | 'silence.detected' | 'silence.resume' | 'sleep.decay.started' | 'error.recoverable' | 'error.fatal' | 'call.ended';
export declare const RESONANCE_INITIAL_STATE: ResonanceCallState;
export declare function isTerminal(state: ResonanceCallState): boolean;
export declare function resonanceCallReducer(state: ResonanceCallState, event: ResonanceCallEvent): ResonanceCallState;