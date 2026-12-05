/**
 * PulseRings - Animated Ring Effects for Recording
 *
 * Provides visual feedback during recording with multiple animation styles:
 * - ping: Simple CSS ping animation
 * - rings: Multiple concentric rings with staggered timing
 * - vad: Voice Activity Detection responsive rings
 *
 * Used by: RecordingControls, VoiceMicButton
 */
import { PulseStyle } from "./types.js";
export interface PulseRingsProps {
  /** Animation style */
  style: PulseStyle;
  /** Ring color name (e.g. 'yellow-500') */
  color?: string;
  /** Audio level 0-255 for VAD style */
  audioLevel?: number;
  /** Whether audio is silent (for VAD color switching) */
  isSilent?: boolean;
  /** Additional container classes */
  className?: string;
}
export declare function PulseRings({ style, color, audioLevel, isSilent, className }: PulseRingsProps): import("react").JSX.Element | null;