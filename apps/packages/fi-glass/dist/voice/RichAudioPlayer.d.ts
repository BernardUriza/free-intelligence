import { AudioSource } from "@free-intelligence/core";
export interface RichAudioPlayerProps {
  /** Audio to play; when it changes the player loads the new source. */
  source?: AudioSource | null;
  /** Start playing as soon as a new source loads. Default false. */
  autoPlay?: boolean;
  /** Seconds the skip-back / skip-forward controls jump. Default 10. */
  skipSeconds?: number;
  /**
   * Compact transport for tight spaces (CONV-MOBILE-RECLAIM / voice-note preview
   * in the mobile composer). Drops the skip-back / stop / skip-forward buttons —
   * keeping only play-pause + scrubber + a SINGLE time readout — so the row fits
   * a phone-width composer beside a primary action (Transcribir / Guardar)
   * instead of pushing it off-screen. The full four-button transport (default)
   * stays for the standalone TTS player where the width is available.
   */
  compact?: boolean;
  /** Show the time readout. Default true. */
  showTime?: boolean;
  /** Called on a playback/load error. */
  onError?: (error: unknown, context: string) => void;
  /** Called when the clip finishes. */
  onEnded?: () => void;
  /** Override the wrapper class. */
  className?: string;
  /** Override the button class (applies to all transport buttons). */
  buttonClassName?: string;
  /** Override the icon class. */
  iconClassName?: string;
  /** Override the progress scrubber class. */
  progressClassName?: string;
}
/**
 * Format seconds as mm:ss (or h:mm:ss past an hour). Pure + exported so the
 * readout formatting is unit-tested without rendering. Guards NaN/negatives
 * (duration is NaN until metadata loads) by collapsing them to 0:00.
 */
export declare function formatPlaybackTime(seconds: number): string;
export declare function RichAudioPlayer({ source, autoPlay, skipSeconds, compact, showTime, onError, onEnded, className, buttonClassName, iconClassName, progressClassName }: RichAudioPlayerProps): import("react").JSX.Element;