/**
 * fi-glass · PersonaSelector — Californio (element 98), configurable optional.
 *
 * A generic, accessible single-select dropdown for choosing a "persona" (or any
 * keyed entity). fi-glass OWNS the dropdown behavior — open/close, click-outside,
 * portal positioning with flip-up, keyboard navigation (Arrow/Enter/Space),
 * focus-on-open, and full ARIA (listbox/option/aria-selected/aria-expanded). That
 * behavior is generic, not domain — it belongs to the framework, the same way the
 * clipboard logic belongs to <CopyButton>.
 *
 * The mechanics here are LIFTED from aurity's proven `components/ui/select.tsx`
 * (the same code, battle-tested in production), decoupled from its two domain
 * deps: the `Button` component (→ plain <button>) and `select-configs` badge
 * palette (→ injected via the renderPersonaBadge slot). No new accessibility
 * dependency is added — the monorepo ships none, and a downloadable framework
 * should not force Radix/React-Aria onto every consumer (og118 charter).
 *
 * DOMAIN stays in the app, injected by slot:
 *  - icons, badges, model metadata → render* slots (each gets `{ selected }`)
 *  - the persona's label/description → getPersonaLabel / getPersonaDescription
 *  - the header copy + the "edit personas" link → renderHeader / renderFooter
 *
 * CONFIGURABILITY (fire test): an app restyles via *ClassName props, relabels via
 * the render slots, or drops a section (omit the slot) — all without touching
 * fi-glass. `<T>` is opaque; the only thing fi-glass reads is the id via
 * getPersonaId.
 */
import { ReactNode } from "react";
export interface PersonaSlotContext {
  /** Whether the persona this slot renders is the selected one. */
  selected: boolean;
}
export interface PersonaSelectorProps<T> {
  /** Available personas (opaque to fi-glass). */
  personas: T[];
  /** Currently selected persona id. */
  selected: string;
  /** Called with the chosen persona id. */
  onSelect: (personaId: string) => void;
  /** How to read the stable id off a persona. */
  getPersonaId: (persona: T) => string;
  /** Loading state — renders renderLoading() (or a minimal default). */
  loading?: boolean;
  /** The persona label shown in the option row. */
  getPersonaLabel?: (persona: T) => ReactNode;
  /** Optional description line under the label. */
  getPersonaDescription?: (persona: T) => ReactNode;
  /** Leading icon for the option row. Receives `{ selected }` for state color. */
  renderPersonaIcon?: (persona: T, ctx: PersonaSlotContext) => ReactNode;
  /** Badge (e.g. model · voice) for the option row. */
  renderPersonaBadge?: (persona: T, ctx: PersonaSlotContext) => ReactNode;
  /** Metadata chips row (e.g. temp / tokens). */
  renderPersonaMeta?: (persona: T) => ReactNode;
  /** The trigger's inner content (before the chevron). Defaults to placeholder. */
  renderTriggerValue?: (selected: T | undefined, isOpen: boolean) => ReactNode;
  /** Dropdown header (e.g. title + count). */
  renderHeader?: (ctx: {
    count: number;
  }) => ReactNode;
  /** Dropdown footer (e.g. an "edit personas" link). `close()` shuts the menu and refocuses the trigger. */
  renderFooter?: (ctx: {
    close: () => void;
  }) => ReactNode;
  /** Loading-state renderer (default: minimal text). */
  renderLoading?: () => ReactNode;
  /** Trigger content when nothing is selected and no renderTriggerValue given. */
  placeholder?: ReactNode;
  /** Root wrapper class. */
  className?: string;
  /** Trigger button class — pass the exact legacy string for byte-identical look. */
  triggerClassName?: string;
  /** Extra class appended to the portalled content panel. */
  contentClassName?: string;
  /** Accessible label for the trigger. */
  ariaLabel?: string;
}
export declare function PersonaSelector<T>({ personas, selected, onSelect, getPersonaId, loading, getPersonaLabel, getPersonaDescription, renderPersonaIcon, renderPersonaBadge, renderPersonaMeta, renderTriggerValue, renderHeader, renderFooter, renderLoading, placeholder, className, triggerClassName, contentClassName, ariaLabel }: PersonaSelectorProps<T>): import("react").JSX.Element;