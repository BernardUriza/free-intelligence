/**
 * fi-glass · a usage bar with an honest unbounded state.
 *
 * `max == null` means NO CEILING, and the component refuses to draw a bar for it:
 * there is no such thing as a percentage of unlimited. It renders the usage on
 * its own instead, so the reader learns the true thing ("40 documents") rather
 * than a comforting fraction of an invented denominator. That mirrors the server
 * contract exactly — `maxBytes: null` travels the wire meaning unlimited, and
 * inventing a ceiling here would launder it back into a number.
 *
 * `max === 0` is not unlimited: nothing fits, so it is 100% full and says so.
 */
import { ReactNode } from "react";
export interface CapacityMeterProps {
  used: number;
  /** The ceiling, or `null`/`undefined` for no ceiling — the bar is then omitted. */
  max?: number | null;
  /**
   * Renders the text. Receives the computed percentage, or `null` when unbounded
   * — so the consumer writes its own words ("40 documents", "no limit") and
   * fi-glass never ships a language.
   */
  label: (percent: number | null) => ReactNode;
  className?: string;
}
export declare function CapacityMeter({ used, max, label, className }: CapacityMeterProps): import("react").JSX.Element;