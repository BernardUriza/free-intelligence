import { PersonaFormValues } from "./schema.js";
import { PersonaHideableField, PersonaOption } from "./types.js";
export interface PersonaFormProps {
  value: PersonaFormValues;
  onChange: (values: PersonaFormValues) => void;
  /** 'create' adds the editable id field; 'edit' shows `personaId` read-only. */
  mode: 'create' | 'edit';
  modelOptions: readonly PersonaOption[];
  voiceOptions?: readonly PersonaOption[];
  hiddenFields?: readonly PersonaHideableField[];
  disabled?: boolean;
  errors?: Record<string, string>;
  personaId?: string;
  showSystemPrompt?: boolean;
  showExamplesSummary?: boolean;
  noVoiceLabel?: string;
}
export declare function generateIdFromName(name: string): string;
export declare function PersonaForm({ value, onChange, mode, modelOptions, voiceOptions, hiddenFields, disabled, errors, personaId, showSystemPrompt, showExamplesSummary, noVoiceLabel }: PersonaFormProps): import("react").JSX.Element;