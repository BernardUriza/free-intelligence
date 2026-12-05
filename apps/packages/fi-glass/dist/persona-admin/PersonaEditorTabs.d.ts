import { Persona, PersonaStore } from "./types.js";
type PersonaPatch = (updates: Partial<Persona>) => void;
export declare function PersonaPromptTab({ persona, onChange }: {
  persona: Persona;
  onChange: PersonaPatch;
}): import("react").JSX.Element;
export declare function PersonaExamplesTab({ persona, onChange }: {
  persona: Persona;
  onChange: PersonaPatch;
}): import("react").JSX.Element;
export declare function PersonaTestTab({ personaId, store }: {
  personaId: string;
  store: Pick<PersonaStore, 'test'>;
}): import("react").JSX.Element;
export {};