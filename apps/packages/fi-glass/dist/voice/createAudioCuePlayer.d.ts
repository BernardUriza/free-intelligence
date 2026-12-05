/**
 * createAudioCuePlayer — the thin Web Audio adapter behind resonanceCueController.
 *
 * Pre-decodes the three cue buffers and plays them with the low latency only the
 * Web Audio API gives (AudioBufferSourceNode, not <audio>). It knows nothing about
 * the FSM — it just plays, loops, and stops. stopLoop/stopAll are best-effort so a
 * teardown never throws, and one-shots self-evict on ended so they can overlap
 * without leaking nodes.
 */
import { ResonanceCuePlayer } from "./resonanceCueController.js";
export interface AudioCueAssets {
  thinking: string;
  crystalline: string;
  ready: string;
}
export interface AudioCuePlayerOptions {
  volume?: number;
}
export interface AudioCuePlayer extends ResonanceCuePlayer {
  preload: () => Promise<void>;
  /** Resume the AudioContext from a user gesture (the call button). Returns the state. */
  resume: () => Promise<string>;
  dispose: () => void;
}
export declare function createAudioCuePlayer(assets: AudioCueAssets, options?: AudioCuePlayerOptions): AudioCuePlayer;