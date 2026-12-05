export interface ComposerMicSlotProps {
  /**
   * Whether voice dictation is wired (an STT adapter exists). Default false →
   * the slot renders disabled/unavailable. No STT backend is required for the
   * slot itself; this flag is the consumer's declaration of capability.
   */
  available?: boolean;
  /** Currently capturing audio. */
  recording?: boolean;
  /** Transcribing / processing — shows a spinner and disables interaction. */
  busy?: boolean;
  /** Begin capture (consumer owns the recorder). Ignored when unavailable. */
  onStart?: () => void;
  /** Stop capture. Ignored when unavailable. */
  onStop?: () => void;
  /** Label/title shown while unavailable. */
  unavailableLabel?: string;
  /** aria-label for the start affordance. */
  startLabel?: string;
  /** aria-label for the stop affordance. */
  stopLabel?: string;
  /** aria-label while busy. */
  busyLabel?: string;
  /** Wrapper class. */
  className?: string;
  /** Button class. */
  buttonClassName?: string;
  /** Icon class. */
  iconClassName?: string;
}
export declare function ComposerMicSlot({ available, recording, busy, onStart, onStop, unavailableLabel, startLabel, stopLabel, busyLabel, className, buttonClassName, iconClassName }: ComposerMicSlotProps): import("react").JSX.Element;