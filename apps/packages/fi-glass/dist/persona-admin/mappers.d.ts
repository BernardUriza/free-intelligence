import { PersonaCreateFormValues, PersonaUpdateFormValues } from "./schema.js";
import { Persona, PersonaCreateRequest, PersonaHideableField, PersonaUpdateRequest } from "./types.js";
export declare function mapFormToCreateRequest(form: PersonaCreateFormValues, hiddenFields?: readonly PersonaHideableField[]): PersonaCreateRequest;
export declare function mapFormToUpdateRequest(form: PersonaUpdateFormValues, hiddenFields?: readonly PersonaHideableField[]): PersonaUpdateRequest;
export declare function mapPersonaToFormValues(persona: Persona): PersonaUpdateFormValues;