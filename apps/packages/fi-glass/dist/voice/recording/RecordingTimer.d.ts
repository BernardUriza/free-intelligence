/**
 * RecordingTimer - Shared Timer Display Component
 *
 * Displays recording time in MM:SS format.
 * Used by: RecordingControls, VoiceMicButton
 *
 * Features:
 * - Multiple size variants
 * - Optional recording dot indicator
 * - Configurable colors
 */
export interface RecordingTimerProps {
  /** Time in seconds */
  time: number;
  /** Whether to show the timer */
  visible?: boolean;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Show blinking recording dot */
  showDot?: boolean;
  /** Text color (domain class) */
  textColor?: string;
  /** Dot color (domain class) */
  dotColor?: string;
  /** Additional classes */
  className?: string;
}
/**
 * Format seconds to MM:SS string
 */
export declare function formatRecordingTime(seconds: number): string;
export declare function RecordingTimer({ time, visible, size, showDot, textColor, dotColor, className }: RecordingTimerProps): import("react").JSX.Element | null;