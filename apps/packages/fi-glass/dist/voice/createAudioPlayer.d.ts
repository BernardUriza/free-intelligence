/**
 * fi-glass · audioPlayer — the reusable TTS *playback* engine (headless).
 *
 * The missing half of the voice stack: `useVoice`/SpeakButton resolve an
 * `AudioSource` (synthesis), but nothing in fi-glass actually PLAYS it — every
 * consumer (aurity, and next og118) had to re-wire its own <audio>, play/stop,
 * loading/error and object-URL cleanup. This engine owns that lifecycle once so
 * apps inherit it instead of re-implementing it.
 *
 * Deliberately framework-agnostic and dependency-injected: it talks to an
 * `AudioElementLike` (defaults to `new Audio()`) and to the object-URL helpers,
 * so the whole state machine — including URL-leak cleanup — is unit-testable in
 * node with a fake element and zero DOM. The React `useAudioPlayer` hook and the
 * `<AudioPlayer>` component are thin shells over this.
 *
 * Ownership rule (avoids the leak in useVoice.close): the engine revokes ONLY
 * the object URLs it created itself (from a Blob). A `{ url }` source is owned by
 * the caller / kept open for streaming, so it is never revoked here.
 */
import { AudioSource } from "@free-intelligence/core";
export type AudioPlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
export interface AudioPlayerState {
  status: AudioPlayerStatus;
  isPlaying: boolean;
  isLoading: boolean;
  error: Error | null;
  /** The URL currently loaded into the element (object URL or external url). */
  currentSrc: string | null;
  /** Seconds; 0 until metadata loads. */
  duration: number;
  currentTime: number;
}
/**
 * The slice of HTMLAudioElement the engine touches. Real playback passes a
 * `new Audio()`; tests pass a fake that drives the same events synchronously.
 */
export interface AudioElementLike {
  src: string;
  currentTime: number;
  readonly duration: number;
  readonly paused: boolean;
  play(): Promise<void>;
  pause(): void;
  load(): void;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}
interface AudioPlayerDeps {
  /** Build the audio element. Default: `() => new Audio()` (browser only). */
  createElement?: () => AudioElementLike;
  /** Default: `URL.createObjectURL`. */
  createObjectURL?: (blob: Blob) => string;
  /** Default: `URL.revokeObjectURL`. */
  revokeObjectURL?: (url: string) => void;
}
export interface AudioPlayerOptions extends AudioPlayerDeps {
  /** Called on a playback/load error (app owns logging/reporting). */
  onError?: (error: unknown, context: string) => void;
  /** Called once when the current clip finishes. */
  onEnded?: () => void;
}
export interface AudioPlayerController {
  getState(): AudioPlayerState;
  /** Subscribe to state changes; returns an unsubscribe fn. */
  subscribe(listener: () => void): () => void;
  /** Point the player at a new source (revokes any previously-owned URL). */
  load(source: AudioSource): void;
  /** Start/resume playback of the loaded source. */
  play(): Promise<void>;
  pause(): void;
  /** Stop, rewind to 0 and release any owned object URL. */
  stop(): void;
  /** Play if paused/idle, pause if playing. */
  toggle(): Promise<void>;
  /**
   * Jump to an absolute position in seconds, clamped to [0, duration] (or
   * [0, seconds] while duration is still unknown). Drives the rich progress
   * bar / scrubber. No-op after dispose or before a source is loaded.
   */
  seek(seconds: number): void;
  /**
   * Move the playhead by a relative delta in seconds (negative = rewind),
   * clamped like `seek`. Powers the "back 10s / forward 10s" controls.
   */
  seekBy(deltaSeconds: number): void;
  /** Tear down: detach listeners, pause, release owned URL. Idempotent. */
  dispose(): void;
}
export declare function createAudioPlayer(options?: AudioPlayerOptions): AudioPlayerController;
export {};