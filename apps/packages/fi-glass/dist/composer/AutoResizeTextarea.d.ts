/**
 * fi-glass · AutoResizeTextarea — textarea that grows with content up to maxRows.
 * Extracted verbatim from aurity ChatUtilities on 2026-06-01 (Americio).
 *
 * Pure: React hooks + DOM measurement only. All styling arrives via className /
 * wrapperClassName, so an app dresses it however it likes.
 */
import { CSSProperties, Ref, TextareaHTMLAttributes } from "react";
export interface AutoResizeTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  ref?: Ref<HTMLTextAreaElement>;
  /** Max rows before scrolling */
  maxRows?: number;
  /** Show character counter */
  showCounter?: boolean;
  /** Max characters */
  maxLength?: number;
  /** Additional wrapper CSS classes */
  wrapperClassName?: string;
  /**
   * Inline style for the wrapper div. Lets the Composer/surface own the input's
   * layout (e.g. `flex: 1 1 0%` so it fills a flex composer) WITHOUT a consumer
   * reaching into the internal `.relative` wrapper from CSS.
   */
  wrapperStyle?: CSSProperties;
}
/**
 * Forwards its ref to the inner <textarea> (B3-FIGLASS-10) so an owner (e.g. the
 * conversation surface) can manage focus through a TYPED handle instead of
 * reaching into this component's internal DOM.
 */
export declare function AutoResizeTextarea({ value, onChange, maxRows, showCounter, maxLength, wrapperClassName, wrapperStyle, className, id, name, ref, ...props }: AutoResizeTextareaProps): import("react").JSX.Element;