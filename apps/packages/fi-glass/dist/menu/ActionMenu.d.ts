/**
 * fi-glass · ActionMenu — the framework's ONE menu, extracted from aurity.
 *
 * aurity is the SSOT of this framework: its chat toolbar has always opened its
 * actions ("Adjuntar archivo", "Cambiar idioma", …) from a trigger that portals
 * a dropdown to `document.body`, positions it off the trigger's rect and opens it
 * UPWARD — because the composer lives at the bottom of the viewport and an
 * in-flow menu would be clipped by the composer's `overflow: hidden`.
 *
 * That anatomy was hand-written inside ChatToolbar, so when og118's composer grew
 * its own actions it could not reuse it and grew a second, incompatible menu. The
 * duplication is the bug. This is aurity's menu, lifted verbatim into the
 * framework so BOTH surfaces render the same thing:
 *
 *   - aurity's shell toolbar → trigger `⋮`, dressed with its own `chat-dropdown`
 *     CSS (the classNames it already used — nothing about it changes).
 *   - og118's composer      → trigger `+`, using the built-in styling.
 *
 * The anatomy (portal, positioning, upward opening, backdrop, dismissal) belongs
 * to the framework; the trigger icon and the dress belong to the consumer.
 */
import { ReactNode } from "react";
export interface MenuAction {
  /** Stable id (also the React key). */
  id: string;
  /** What the user reads ("Adjuntar archivo"). */
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  /**
   * Dress for THIS item — aurity paints its destructive and dev-tool entries
   * differently (`chat-dropdown-item-danger`, the amber curl one). Falls back to
   * the menu's `itemClassName`.
   */
  className?: string;
  /** Rule above the item (aurity's `chat-dropdown-divider`). */
  dividerBefore?: boolean;
  /**
   * Class on a wrapper around the item — aurity gates two entries to the compact
   * layout with `@md:hidden` (they have their own buttons when there is room).
   */
  wrapperClassName?: string;
}
export interface ActionMenuProps {
  actions: MenuAction[];
  /** The trigger's content — aurity passes `⋮`, the composer passes `+`. */
  trigger: ReactNode;
  /** aria-label/title of the trigger. */
  triggerLabel: string;
  triggerClassName?: string;
  /** Inline dress for the trigger (unstyled consumers). Deliberately unannotated:
   *  CI resolves two csstype versions and a typed CSSProperties clashes. */
  triggerStyle?: Record<string, unknown>;
  disabled?: boolean;
  /** Dress for the dropdown. aurity passes `chat-dropdown`. */
  menuClassName?: string;
  /** Dress for each item. aurity passes `chat-dropdown-item`. */
  itemClassName?: string;
  /** Dress for a divider. aurity passes `chat-dropdown-divider`. */
  dividerClassName?: string;
  /** Marks the trigger for tests/consumers (e.g. `data-fi-composer-actions`). */
  triggerAttribute?: string;
}
export declare function ActionMenu({ actions, trigger, triggerLabel, triggerClassName, triggerStyle, disabled, menuClassName, itemClassName, dividerClassName, triggerAttribute }: ActionMenuProps): import("react").JSX.Element | null;