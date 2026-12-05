/**
 * fi-glass · sidebar/resource item primitives (B3-FIGLASS-SHELL-PRIMITIVES-1A).
 *
 * The shell anatomy that og118 hand-wrote twice (`og-chat-item` for conversations,
 * `og-project-item` for projects — structural twins per the audit) lifted into the
 * framework so og118/slate/paper render a selectable resource row with actions
 * without re-authoring the skeleton. The framework owns the *anatomy* (row,
 * selected/hover/keyboard, title/subtitle/meta slots, inline-rename state machine,
 * destructive action revealed on hover/touch); the consumer owns the *meaning*
 * (what the resource is, the copy, the handlers, the confirm).
 *
 * - {@link AgentSidebarItem} — the row (slots + selected/keyboard/hover).
 * - {@link EditableResourceItem} — a row whose title edits in place (the #283
 *   rename affordance, now framework-owned, with the same Enter/Escape/blur
 *   contract — Escape's blur must not re-commit the discarded draft).
 * - {@link ItemActionSlot} / {@link DestructiveActionSlot} — hover/touch-revealed
 *   action buttons; the destructive variant tints danger and the consumer wires
 *   its own confirm.
 * - {@link useInlineRename} — the rename state machine on its own, for any surface
 *   that needs in-place editing without the full row.
 */
import { ChangeEvent, KeyboardEvent, MouseEvent, ReactNode } from "react";
export interface ItemActionSlotProps {
  /** Accessible label — the consumer supplies the copy (e.g. "Renombrar chat"). */
  label: string;
  /** Fired on click/activation; the click never bubbles to the row's onSelect. */
  onActivate: () => void;
  disabled?: boolean;
  /** Tint the action as destructive (danger color on hover). */
  danger?: boolean;
  className?: string;
  /** The glyph/icon to render inside the button. */
  children: ReactNode;
}
export declare function ItemActionSlot({ label, onActivate, disabled, danger, className, children }: ItemActionSlotProps): import("react").JSX.Element;
export type DestructiveActionSlotProps = Omit<ItemActionSlotProps, 'danger'>;
export declare function DestructiveActionSlot(props: DestructiveActionSlotProps): import("react").JSX.Element;
export interface UseInlineRenameOptions {
  maxLength?: number;
  /**
   * What an empty draft means on commit. `revert` (default) calls `onRename('')`
   * so the consumer can fall back to an auto-derived title; `keep` cancels
   * silently and leaves the current value.
   */
  emptyPolicy?: 'revert' | 'keep';
}
export interface InlineRename {
  editing: boolean;
  draft: string;
  start: () => void;
  cancel: () => void;
  /** Spread onto the `<input>` — wires value, Enter/Escape/blur, and click-stop. */
  inputProps: {
    value: string;
    maxLength?: number;
    autoFocus: true;
    onChange: (e: ChangeEvent<HTMLInputElement>) => void;
    onBlur: () => void;
    onClick: (e: MouseEvent) => void;
    onKeyDown: (e: KeyboardEvent) => void;
  };
}
export declare function useInlineRename(value: string, onRename: (next: string) => void, { maxLength, emptyPolicy }?: UseInlineRenameOptions): InlineRename;
export interface AgentSidebarItemProps {
  selected: boolean;
  onSelect: () => void;
  /** A plain string is wrapped in the title slot; a node (e.g. the rename input) is used as-is. */
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  /** Action buttons rendered at the end of the row (e.g. {@link DestructiveActionSlot}). */
  actions?: ReactNode;
  disabled?: boolean;
  /** When the row is being edited in place: non-interactive, no hover-select. */
  editing?: boolean;
  /**
   * Fire `onSelect` even when the row is already selected, so the consumer can
   * treat the click as a toggle-off (an active-project row deselects). Default
   * false — a selected row is inert (re-clicking the open conversation is a no-op).
   */
  toggleable?: boolean;
  ariaLabel?: string;
  className?: string;
}
export declare function AgentSidebarItem({ selected, onSelect, title, subtitle, meta, actions, disabled, editing, toggleable, ariaLabel, className }: AgentSidebarItemProps): import("react").JSX.Element;
export interface EditableResourceItemProps {
  title: string;
  selected: boolean;
  onSelect: () => void;
  onRename: (next: string) => void;
  subtitle?: ReactNode;
  meta?: ReactNode;
  /** Extra actions (e.g. delete) rendered after the rename trigger. */
  actions?: ReactNode;
  disabled?: boolean;
  maxLength?: number;
  emptyPolicy?: 'revert' | 'keep';
  /** Accessible label for the rename trigger (consumer copy). */
  renameLabel: string;
  /** Accessible label for the rename input (consumer copy). */
  renameInputLabel: string;
  /** Glyph for the rename trigger; defaults to a pencil. */
  renameGlyph?: ReactNode;
  ariaLabel?: string;
}
export declare function EditableResourceItem({ title, selected, onSelect, onRename, subtitle, meta, actions, disabled, maxLength, emptyPolicy, renameLabel, renameInputLabel, renameGlyph, ariaLabel }: EditableResourceItemProps): import("react").JSX.Element;