/**
 * AgentWorkspaceShell — the viewport-locked agent-workspace PAGE primitive
 * (FG-4, canary-driven upstream loop, captured by activist-os's FiGlassPrimary).
 *
 * FG-1/FG-2 gave AgentConversationSurface a `layout="contained"` mode so it can
 * live inside a fixed-height cell. But every consumer still hand-rolled the page
 * that wraps it: header + main grid + conversation column + artifact rail +
 * footer, viewport-locked with no page overflow. This primitive composes that
 * page from SLOTS — the next rung toward declarative AgentAppScreen templates.
 *
 * It is pure composition: the conversation is a slot (the app passes its own
 * AgentConversationSurface), not constructed here. Material-agnostic and
 * app-neutral — markers/classes only, no real aurora visual CSS yet.
 *
 * B3-FIGLASS-MOBILE-1: an optional left `sidebar` slot (e.g. a chat list) with an
 * opt-in mobile drawer. Without `sidebar` the output is byte-identical to the
 * original page primitive (activist-os unaffected). With `sidebar` + `responsive`,
 * the sidebar is a static left column on desktop and an off-canvas drawer below
 * `mobileQuery` — hamburger toggle, tap-overlay/Escape/selection close, body
 * scroll lock, inert+aria-hidden when closed. The consumer closes the drawer on
 * selection via the render-prop api (`{ close }`), so fi-glass never reaches into
 * the consumer's DOM. Inline styles + one idempotent <style> tag → zero
 * CSS-coupling, no consumer import.
 *
 * B3-FIGLASS-SWIPE-1: in drawer mode the panel also answers the native gesture —
 * drag right from the left edge to pull it in, drag left to push it back out,
 * following the finger and settling by distance or flick speed (`useEdgeSwipe`).
 * A mostly-vertical move releases the gesture so lists keep scrolling. Opt out
 * with `swipe={false}`.
 *
 * B3-FIGLASS-SEMANTIC-SHELL-1: the slot wrappers are DOM landmarks, not bare divs —
 * `<header>`/`<main>`/`<aside>` (rail)/`<footer>` for the page column and a labelled
 * `<nav>` for the sidebar. The `data-fi-slot` attributes and inline styles are
 * preserved, so the change is visual-equivalent and consumers need no new CSS.
 */
import { CSSProperties, ReactNode } from "react";
export type AgentWorkspaceShellVisual = 'aurora' | 'midnight' | 'clinical';
export type AgentWorkspaceShellDensity = 'compact' | 'comfortable' | 'spacious';
/** Imperative drawer controls handed to the sidebar slot in `responsive` mode. */
export interface AgentWorkspaceShellApi {
  /** Whether the mobile drawer is open (always false on desktop / non-responsive). */
  isOpen: boolean;
  /** Whether the shell is in the mobile/drawer breakpoint. */
  isMobile: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}
type SidebarSlot = ReactNode | ((api: AgentWorkspaceShellApi) => ReactNode);
export interface AgentWorkspaceShellProps {
  visual?: AgentWorkspaceShellVisual;
  density?: AgentWorkspaceShellDensity;
  header?: ReactNode;
  conversation: ReactNode;
  rail?: ReactNode;
  footer?: ReactNode;
  /**
   * Optional left chrome (e.g. a conversation list). A render function receives
   * the drawer api so the consumer can `close()` on selection/new without the
   * shell touching its internals. Omit it for the original page primitive.
   */
  sidebar?: SidebarSlot;
  /**
   * Opt into the mobile drawer behavior for the `sidebar`. Default `false` keeps
   * the sidebar a static column at every width. No effect without `sidebar`.
   */
  responsive?: boolean;
  /** Media query that switches the sidebar into drawer mode. Default {@link FI_MOBILE_QUERY}. */
  mobileQuery?: string;
  /** Desktop sidebar width (number → px). Default `280`. */
  sidebarWidth?: number | string;
  /** Accessible label for the drawer toggle. Default `Conversaciones`. */
  toggleLabel?: string;
  /**
   * Edge-swipe gesture for the mobile drawer (drag right from the left edge to
   * open, drag left to close, panel follows the finger). Only active in drawer
   * mode. Default `true` — the gesture is the expected phone affordance.
   */
  swipe?: boolean;
  /** Width of the left hot zone that starts the open gesture. Default `24`. */
  swipeEdgeSize?: number;
  className?: string;
  style?: CSSProperties;
}
export declare function AgentWorkspaceShell({ visual, density, header, conversation, rail, footer, sidebar, responsive, mobileQuery, sidebarWidth, toggleLabel, swipe, swipeEdgeSize, className, style }: AgentWorkspaceShellProps): import("react").JSX.Element;
export {};