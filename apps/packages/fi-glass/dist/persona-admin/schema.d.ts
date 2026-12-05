import { z } from "zod";
export declare const PERSONA_ID_PATTERN: RegExp;
export declare const personaExampleSchema: z.ZodObject<{
  input: z.ZodString;
  output: z.ZodUnion<readonly [z.ZodString, z.ZodRecord<z.ZodString, z.ZodUnknown>]>;
}, z.core.$strip>;
export declare const personaCreateSchema: z.ZodObject<{
  name: z.ZodString;
  description: z.ZodString;
  system_prompt: z.ZodString;
  model: z.ZodString;
  voice: z.ZodOptional<z.ZodNullable<z.ZodString>>;
  temperature: z.ZodNumber;
  max_tokens: z.ZodNumber;
  examples: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodObject<{
    input: z.ZodString;
    output: z.ZodUnion<readonly [z.ZodString, z.ZodRecord<z.ZodString, z.ZodUnknown>]>;
  }, z.core.$strip>>>>;
  id: z.ZodString;
}, z.core.$strip>;
export declare const personaUpdateSchema: z.ZodObject<{
  name: z.ZodOptional<z.ZodString>;
  description: z.ZodOptional<z.ZodString>;
  system_prompt: z.ZodOptional<z.ZodString>;
  model: z.ZodOptional<z.ZodString>;
  voice: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
  temperature: z.ZodOptional<z.ZodNumber>;
  max_tokens: z.ZodOptional<z.ZodNumber>;
  examples: z.ZodOptional<z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodObject<{
    input: z.ZodString;
    output: z.ZodUnion<readonly [z.ZodString, z.ZodRecord<z.ZodString, z.ZodUnknown>]>;
  }, z.core.$strip>>>>>;
}, z.core.$strip>;
export type PersonaCreateFormValues = z.infer<typeof personaCreateSchema>;
export type PersonaUpdateFormValues = z.infer<typeof personaUpdateSchema>;
export type PersonaFormValues = PersonaCreateFormValues | PersonaUpdateFormValues;
export declare const DEFAULT_PERSONA_VALUES: PersonaCreateFormValues;
export declare const PERSONA_FIELD_CONSTRAINTS: {
  readonly name: {
    readonly min: 1;
    readonly max: 100;
  };
  readonly description: {
    readonly min: 10;
    readonly max: 500;
  };
  readonly system_prompt: {
    readonly min: 20;
    readonly max: 10000;
  };
  readonly id: {
    readonly min: 1;
    readonly max: 64;
    readonly pattern: RegExp;
  };
  readonly temperature: {
    readonly min: 0;
    readonly max: 1;
    readonly step: 0.05;
  };
  readonly max_tokens: {
    readonly min: 1;
    readonly max: 8192;
    readonly step: 256;
  };
};
export interface PersonaValidation<T> {
  success: boolean;
  data?: T;
  errors?: Record<string, string>;
}
export declare function validatePersonaCreate(data: unknown): PersonaValidation<PersonaCreateFormValues>;
export declare function validatePersonaUpdate(data: unknown): PersonaValidation<PersonaUpdateFormValues>;