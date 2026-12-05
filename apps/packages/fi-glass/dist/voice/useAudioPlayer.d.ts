import { AudioSource } from "@free-intelligence/core";
import { AudioPlayerOptions, AudioPlayerState } from "./createAudioPlayer.js";
export interface UseAudioPlayerOptions {
  onError?: (error: unknown, context: string) => void;
  onEnded?: () => void;
  /**
   * Dependency overrides forwarded to the engine. Apps never need these; tests
   * and non-DOM environments inject a fake element / URL helpers.
   */
  deps?: Pick<AudioPlayerOptions, 'createElement' | 'createObjectURL' | 'revokeObjectURL'>;
}
export interface UseAudioPlayerReturn extends AudioPlayerState {
  /** Point the player at a source without starting it. */
  load: (source: AudioSource) => void;
  play: () => Promise<void>;
  pause: () => void;
  stop: () => void;
  toggle: () => Promise<void>;
  /** Jump to an absolute position (seconds), clamped to [0, duration]. */
  seek: (seconds: number) => void;
  /** Move the playhead by a relative delta (seconds); negative rewinds. */
  seekBy: (deltaSeconds: number) => void;
  /** Convenience: load a source and immediately play it. */
  playSource: (source: AudioSource) => Promise<void>;
}
export declare function useAudioPlayer(opts?: UseAudioPlayerOptions): UseAudioPlayerReturn;