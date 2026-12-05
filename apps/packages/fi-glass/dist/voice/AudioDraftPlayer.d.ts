import { AudioArtifact } from "./audioArtifact.js";
export interface AudioDraftPlayerProps {
  /** The draft artifact (the just-recorded, not-yet-acted-on audio). */
  artifact: AudioArtifact;
  /** Resolve a playback object URL for the artifact (revoked here on unmount). */
  onGetPlaybackUrl?: (id: string) => Promise<string | null>;
  /** Primary action — transcribe / send / use the draft. */
  onPrimary?: (id: string) => void;
  /** Discard the draft (deletes the real artifact). */
  onDiscard?: (id: string) => void;
  /** Retry a failed primary action. */
  onRetry?: (id: string) => void;
  /** Resume a paused recording. When provided, a Resume button replaces the
   * primary action (the user hasn't finished recording yet). */
  onResume?: () => void;
  /** Everything recorded so far, available while paused (segmented pause).
   * When set, the paused row plays it back through RichAudioPlayer. */
  pausedPreview?: Blob | null;
  /** Label for the primary action button (default: "Transcribir"). */
  primaryActionLabel?: string;
  /**
   * Visual chrome (COMPOSER-FRAME-2):
   *  - `"card"` (default): standalone frosted card — the sibling-card layout
   *    existing consumers render above the composer.
   *  - `"row"`: bare flex row for living INSIDE the composer box (the
   *    ComposerFrame header slot) — no background, border, radius or shadow;
   *    the box already provides the chrome.
   */
  variant?: 'card' | 'row';
  className?: string;
}
export declare function AudioDraftPlayer({ artifact, onGetPlaybackUrl, onPrimary, onDiscard, onRetry, onResume, pausedPreview, primaryActionLabel, variant, className }: AudioDraftPlayerProps): import("react").JSX.Element;