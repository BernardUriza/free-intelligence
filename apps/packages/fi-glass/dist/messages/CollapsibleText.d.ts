/**
 * fi-glass · CollapsibleText — ChatGPT-style disclosure clamp for long content.
 *
 * Long content is clamped to `maxHeight` with a CSS mask-image gradient fading
 * out the last `fadeHeight` pixels (the text itself fades — no overlay), plus a
 * "show more / show less" toggle wired as a WAI-ARIA disclosure
 * (aria-expanded + aria-controls). Reverse-engineered from chatgpt.com's
 * collapsed user messages (max-height 264px = 11 lines × 24px leading,
 * mask-image linear-gradient over the final 48px).
 *
 * Measurement is content-driven: a ResizeObserver compares scrollHeight against
 * the clamp, so the toggle only renders when the content actually overflows.
 * SSR-safe — the first paint renders unclamped and clamps on mount.
 */
import { ReactNode } from "react";
export interface CollapsibleTextProps {
  children: ReactNode;
  /** Collapsed max height in px. Default 264 (11 lines at 24px leading). */
  maxHeight?: number;
  /** Height in px of the fade-out mask at the bottom of clamped content. Default 48. */
  fadeHeight?: number;
  /** Toggle copy when collapsed. Default: "Mostrar más". */
  showMoreLabel?: string;
  /** Toggle copy when expanded. Default: "Mostrar menos". */
  showLessLabel?: string;
  /** Wrapper class (style hook for the app). */
  className?: string;
  /** Toggle button class. When set, the unstyled default is dropped. */
  toggleClassName?: string;
}
export declare function CollapsibleText({ children, maxHeight, fadeHeight, showMoreLabel, showLessLabel, className, toggleClassName }: CollapsibleTextProps): import("react").JSX.Element;