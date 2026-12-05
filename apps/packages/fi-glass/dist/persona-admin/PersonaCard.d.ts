import { Persona, PersonaHideableField } from "./types.js";
export interface PersonaCardProps {
  persona: Persona;
  selected?: boolean;
  onSelect?: () => void;
  onEdit: () => void;
  /** Omit for a persona that must not be deleted. */
  onDelete?: () => void;
  /** Any CSS color; tints the card border and icon. */
  accentColor?: string;
  hiddenFields?: readonly PersonaHideableField[];
  locale?: string;
}
export declare function PersonaCard({ persona, selected, onSelect, onEdit, onDelete, accentColor, hiddenFields, locale }: PersonaCardProps): import("react").JSX.Element;