import { ReactNode } from "react";
import { PersonaCreateFormValues } from "./schema.js";
import { Persona, PersonaHideableField, PersonaOption, PersonaStore } from "./types.js";
export interface PersonaCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  store: Pick<PersonaStore, 'create'>;
  onCreated: (persona: Persona) => void;
  modelOptions: readonly PersonaOption[];
  voiceOptions?: readonly PersonaOption[];
  hiddenFields?: readonly PersonaHideableField[];
  initialValues?: Partial<PersonaCreateFormValues>;
  /** Consumer-specific fields rendered above the form (e.g. a slot picker). */
  renderExtraFields?: () => ReactNode;
  /** Runs after the form validates and before `store.create`; a string blocks submit and is shown as the error. */
  validateExtra?: () => string | null;
  title?: string;
  subtitle?: string;
  submitLabel?: string;
}
export declare function PersonaCreateModal({ open, onOpenChange, store, onCreated, modelOptions, voiceOptions, hiddenFields, initialValues, renderExtraFields, validateExtra, title, subtitle, submitLabel }: PersonaCreateModalProps): import("react").JSX.Element | null;