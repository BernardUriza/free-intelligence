/**
 * StatusText - Recording Status Display Component
 *
 * Shows current recording status with optional loader.
 * Used by: RecordingControls, VoiceMicButton
 */
export interface StatusTextProps {
  /** Status message to display */
  text: string;
  /** Text color (domain class) */
  color?: string;
  /** Show loading spinner */
  showLoader?: boolean;
  /** Animate with pulse effect */
  animate?: boolean;
  /** Additional classes */
  className?: string;
}
export declare function StatusText({ text, color, showLoader, animate, className }: StatusTextProps): import("react").JSX.Element;