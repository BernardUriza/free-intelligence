/**
 * fi-glass · the trail back out of a workspace detail.
 *
 * `AgentWorkspaceShell` has no header slot to hang this on — checked before
 * writing it (Art. 6) — so it is a primitive rather than a shell prop.
 *
 * A `<nav>` with an accessible name, and the last crumb marked
 * `aria-current="page"`: that is what tells a screen reader which one is where
 * you already are, instead of announcing every crumb as an equal link.
 */
import { ReactNode } from "react";
export interface BreadcrumbCrumb {
  label: string;
  /** A crumb without `href` and without `onClick` is inert — the current page. */
  href?: string;
  onClick?: () => void;
}
export interface WorkspaceBreadcrumbProps {
  crumbs: BreadcrumbCrumb[];
  /** Rendered between crumbs. Default "/". */
  separator?: ReactNode;
  ariaLabel: string;
  className?: string;
}
export declare function WorkspaceBreadcrumb({ crumbs, separator, ariaLabel, className }: WorkspaceBreadcrumbProps): import("react").JSX.Element;