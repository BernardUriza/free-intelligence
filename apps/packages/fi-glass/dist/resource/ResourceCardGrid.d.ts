/**
 * fi-glass · the card grid of a resource index, and the card itself.
 *
 * A semantic `<ul>` of `<li>` — not a pile of divs — so a screen reader can
 * announce how many resources there are and move between them. `grid-auto-rows:
 * 1fr` keeps every card in a row the same height, which is why the description
 * clamps at three lines instead of stretching its neighbours.
 *
 * The card renders as an `<a>` when given `href` and a `<button>` otherwise. That
 * is not cosmetic: a real link is middle-clickable, openable in a new tab, and
 * shows its target in the status bar — everything a div-with-onClick throws away.
 */
import { ReactNode } from "react";
export interface ResourceCardProps {
  title: string;
  /** Clamped to three lines. Omit (or empty) and the row simply is not rendered. */
  description?: string;
  /** Already-formatted, e.g. "Updated 6 days ago" — fi-glass does no i18n or relative time. */
  meta?: ReactNode;
  /** Renders a real anchor. Without it the card is a button. */
  href?: string;
  onClick?: () => void;
  className?: string;
}
export declare function ResourceCard({ title, description, meta, href, onClick, className }: ResourceCardProps): import("react").JSX.Element;
export interface ResourceCardGridProps {
  /** One `<li>` per child. Pass {@link ResourceCard}s. */
  children: ReactNode[];
  /** Rendered INSTEAD of the grid when there are no children. */
  emptyState?: ReactNode;
  /** Required: the list needs a name for the same reason the search box does. */
  ariaLabel: string;
  className?: string;
}
export declare function ResourceCardGrid({ children, emptyState, ariaLabel, className }: ResourceCardGridProps): import("react").JSX.Element;