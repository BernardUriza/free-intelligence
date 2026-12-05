/**
 * fi-glass · the small card for one document in a rail's knowledge panel, and
 * the two-column grid they sit in.
 *
 * Deliberately not a `ResourceCard` in miniature: this one clamps its title at
 * two lines, pins its meta to the bottom so a grid row stays even, and carries a
 * type badge. Forcing both through one component would mean a `variant` prop
 * that reads as configuration and behaves as two components.
 */
import { ReactNode } from "react";
export interface DocCardProps {
  title: string;
  /** Already formatted, e.g. "67 lines" / "4 chunks". */
  meta?: ReactNode;
  /** Short type marker, e.g. "TEXT". Rendered uppercase by the stylesheet. */
  badge?: string;
  onClick?: () => void;
  className?: string;
}
export declare function DocCard({ title, meta, badge, onClick, className }: DocCardProps): import("react").JSX.Element;
export interface DocCardGridProps {
  children: ReactNode[];
  emptyState?: ReactNode;
  ariaLabel: string;
  className?: string;
}
export declare function DocCardGrid({ children, emptyState, ariaLabel, className }: DocCardGridProps): import("react").JSX.Element;