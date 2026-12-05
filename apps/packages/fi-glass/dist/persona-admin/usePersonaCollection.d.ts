import { Persona, PersonaConfirm, PersonaStore } from "./types.js";
export interface UsePersonaCollectionOptions {
  confirm?: PersonaConfirm;
  deleteConfirmMessage?: (persona: Persona) => string;
}
export interface PersonaCollection {
  personas: Persona[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  /** Insert or replace by id (after a create or a save). */
  upsert: (persona: Persona) => void;
  /** Drop by id without calling the store (after the editor already deleted it). */
  forget: (personaId: string) => void;
  /** Confirms, then calls `store.remove`. Resolves true only if the persona was deleted. */
  remove: (persona: Persona) => Promise<boolean>;
  removeError: string | null;
  clearRemoveError: () => void;
}
export declare function usePersonaCollection(store: Pick<PersonaStore, 'list' | 'remove'>, { confirm, deleteConfirmMessage }?: UsePersonaCollectionOptions): PersonaCollection;