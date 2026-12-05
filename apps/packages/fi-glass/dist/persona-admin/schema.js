import { z } from "zod";
// src/persona-admin/schema.ts
const PERSONA_ID_PATTERN = /^[a-z][a-z0-9_]*$/;
const personaExampleSchema = z.object({
	input: z.string().min(1, { message: "Input is required" }),
	output: z.union([z.string(), z.record(z.string(), z.unknown())])
});
const basePersonaSchema = z.object({
	name: z.string().min(1, "El nombre es requerido").max(100, "El nombre no puede exceder 100 caracteres"),
	description: z.string().min(10, "La descripción debe tener al menos 10 caracteres").max(500, "La descripción no puede exceder 500 caracteres"),
	system_prompt: z.string().min(20, "El prompt del sistema debe tener al menos 20 caracteres").max(1e4, "El prompt del sistema no puede exceder 10,000 caracteres"),
	model: z.string().min(1, "El modelo es requerido"),
	voice: z.string().nullable().optional(),
	temperature: z.number().min(0, "La temperatura debe ser al menos 0").max(1, "La temperatura no puede exceder 1"),
	max_tokens: z.number().int("Max tokens debe ser un número entero").min(1, "Max tokens debe ser al menos 1").max(8192, "Max tokens no puede exceder 8192"),
	examples: z.array(personaExampleSchema).optional().default([])
});
const personaCreateSchema = basePersonaSchema.extend({ id: z.string().min(1, "El ID es requerido").max(64, "El ID no puede exceder 64 caracteres").regex(PERSONA_ID_PATTERN, "El ID debe empezar con letra minúscula y solo contener letras, números y guiones bajos") });
const personaUpdateSchema = basePersonaSchema.partial();
const DEFAULT_PERSONA_VALUES = {
	id: "",
	name: "",
	description: "",
	system_prompt: "",
	model: "qwen3:1.7b",
	voice: "nova",
	temperature: .7,
	max_tokens: 2048,
	examples: []
};
const PERSONA_FIELD_CONSTRAINTS = {
	name: {
		min: 1,
		max: 100
	},
	description: {
		min: 10,
		max: 500
	},
	system_prompt: {
		min: 20,
		max: 1e4
	},
	id: {
		min: 1,
		max: 64,
		pattern: PERSONA_ID_PATTERN
	},
	temperature: {
		min: 0,
		max: 1,
		step: .05
	},
	max_tokens: {
		min: 1,
		max: 8192,
		step: 256
	}
};
function toResult(result) {
	if (result.success) return {
		success: true,
		data: result.data
	};
	const errors = {};
	for (const issue of result.error.issues) {
		const path = issue.path.join(".") || "root";
		if (!(path in errors)) errors[path] = issue.message;
	}
	return {
		success: false,
		errors
	};
}
function validatePersonaCreate(data) {
	return toResult(personaCreateSchema.safeParse(data));
}
function validatePersonaUpdate(data) {
	return toResult(personaUpdateSchema.safeParse(data));
}
export { DEFAULT_PERSONA_VALUES, PERSONA_FIELD_CONSTRAINTS, PERSONA_ID_PATTERN, personaCreateSchema, personaExampleSchema, personaUpdateSchema, validatePersonaCreate, validatePersonaUpdate };

//# sourceMappingURL=schema.js.map