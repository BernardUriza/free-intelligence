/**
 * RecordingButton - Shared Recording Button Component
 *
 * A configurable circular button for recording controls.
 * Used by: RecordingControls (medical), VoiceMicButton (chat)
 *
 * Features:
 * - Multiple sizes (sm, md, lg, xl)
 * - Configurable colors per state
 * - Icon customization
 * - Accessibility (aria-label, disabled states)
 * - Optional pulse animations
 */
import { Ref } from "react";
import { LucideIcon } from "lucide-react";
import { ButtonSize } from "./types.js";
export interface RecordingButtonProps {
  /** Button size variant */
  size?: ButtonSize;
  /** Background color (domain class) */
  bgColor: string;
  /** Icon to display */
  icon: LucideIcon;
  /** Whether icon should spin (for loading states) */
  iconSpin?: boolean;
  /** Icon color (domain class, default: rec-icon-white) */
  iconColor?: string;
  /** Whether button is disabled */
  disabled?: boolean;
  /** Click handler */
  onClick: () => void;
  /** Accessibility label */
  ariaLabel: string;
  /** Additional button classes */
  className?: string;
  /** Border/ring styles for accessibility */
  borderStyle?: string;
  /** Animation classes (e.g., animate-heartbeat) */
  animate?: string;
  ref?: Ref<HTMLButtonElement>;
}
export declare function RecordingButton({ size, bgColor, icon: Icon, iconSpin, iconColor, disabled, onClick, ariaLabel, className, borderStyle, animate, ref }: RecordingButtonProps): import("react").JSX.Element;