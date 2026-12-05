/**
 * fi-glass · the stacked panels of a workspace rail.
 *
 * `RailPanelStack` draws the bordered, rounded container; `RailPanel` is one
 * section inside it, with a head (title + actions) over its body. Dividers come
 * from an adjacency rule, not from a prop the consumer has to get right — the
 * first panel is never asked to know it is first.
 */
import { ReactNode } from "react";
export interface RailPanelProps {
  /** A string is wrapped in the title slot; a node is used as-is. */
  title: ReactNode;
  children?: ReactNode;
  /** Controls rendered at the end of the head row (e.g. add / search). */
  actionSlot?: ReactNode;
  className?: string;
}
export declare function RailPanel({ title, children, actionSlot, className }: RailPanelProps): import("react").JSX.Element;
export interface RailPanelStackProps {
  children: ReactNode;
  className?: string;
}
export declare function RailPanelStack({ children, className }: RailPanelStackProps): import("react").JSX.Element;