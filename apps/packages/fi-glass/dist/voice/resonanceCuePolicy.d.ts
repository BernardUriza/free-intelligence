/**
 * resonanceCuePolicy — the pure decision layer for RESONANCE's audio cues.
 *
 * Maps a single FSM transition (previousState, nextState, event) to the cue
 * actions to run. No Web Audio, no timers — so "right cue only on its transition"
 * and "the thinking loop can never hang" are provable with plain assertions.
 *
 * The load-bearing rule: stopLoop(thinking) is derived from LEAVING the thinking
 * state, not from a specific event. That makes it impossible to strand the loop —
 * a barge-in, an agent error, a hangup, or any future transition out of thinking
 * all stop it. stopAll is layered on top for terminal/teardown paths.
 */
import { ResonanceCallEvent, ResonanceCallState } from "./resonanceCallMachine.js";
export type ResonanceCueName = 'thinking' | 'crystalline' | 'ready';
export type ResonanceCueAction = {
  type: 'playLoop';
  cue: 'thinking';
} | {
  type: 'stopLoop';
  cue: 'thinking';
} | {
  type: 'playOnce';
  cue: 'crystalline' | 'ready';
} | {
  type: 'stopAll';
};
export interface ResonanceCuePolicyInput {
  previousState: ResonanceCallState;
  nextState: ResonanceCallState;
  event: ResonanceCallEvent;
}
export declare function resonanceCuePolicy(input: ResonanceCuePolicyInput): ResonanceCueAction[];