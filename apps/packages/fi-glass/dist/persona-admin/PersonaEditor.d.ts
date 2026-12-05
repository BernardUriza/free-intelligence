import { Persona, PersonaConfirm, PersonaHideableField, PersonaOption, PersonaStore } from "./types.js";
export type PersonaEditorTab = 'config' | 'prompt' | 'examples' | 'test';
export interface PersonaEditorProps {
  personaId: string;
  open: boolean;
  onClose: () => void;
  onSaved: (persona: Persona) => void;
  store: Pick<PersonaStore, 'get' | 'update' | 'test'> & Partial<Pick<PersonaStore, 'remove'>>;
  modelOptions: readonly PersonaOption[];
  voiceOptions?: readonly PersonaOption[];
  hiddenFields?: readonly PersonaHideableField[];
  /** Shows the delete action when given together with `store.remove`. */
  onDeleted?: (personaId: string) => void;
  confirm?: PersonaConfirm;
  deleteConfirmMessage?: (persona: Persona) => string;
  locale?: string;
}
export declare const defaultDeleteConfirmMessage: (persona: Persona) => string;
export declare function PersonaEditor({ personaId, open, onClose, onSaved, store, modelOptions, voiceOptions, hiddenFields, onDeleted, confirm, deleteConfirmMessage, locale }: PersonaEditorProps): import("react").JSX.Element | null;