// src/persona-admin/mappers.ts
function omitHidden(request, hiddenFields) {
	if (hiddenFields.length === 0) return request;
	const copy = { ...request };
	for (const field of hiddenFields) delete copy[field];
	return copy;
}
function mapFormToCreateRequest(form, hiddenFields = []) {
	return omitHidden({
		id: form.id,
		name: form.name,
		description: form.description,
		system_prompt: form.system_prompt,
		model: form.model,
		voice: form.voice,
		temperature: form.temperature,
		max_tokens: form.max_tokens,
		examples: form.examples
	}, hiddenFields);
}
function mapFormToUpdateRequest(form, hiddenFields = []) {
	const request = {};
	if (form.name !== void 0) request.name = form.name;
	if (form.description !== void 0) request.description = form.description;
	if (form.system_prompt !== void 0) request.system_prompt = form.system_prompt;
	if (form.model !== void 0) request.model = form.model;
	if (form.voice !== void 0) request.voice = form.voice;
	if (form.temperature !== void 0) request.temperature = form.temperature;
	if (form.max_tokens !== void 0) request.max_tokens = form.max_tokens;
	if (form.examples !== void 0) request.examples = form.examples;
	return omitHidden(request, hiddenFields);
}
function mapPersonaToFormValues(persona) {
	return {
		name: persona.name,
		description: persona.description,
		system_prompt: persona.system_prompt,
		model: persona.model,
		voice: persona.voice ?? null,
		temperature: persona.temperature,
		max_tokens: persona.max_tokens,
		examples: persona.examples
	};
}
export { mapFormToCreateRequest, mapFormToUpdateRequest, mapPersonaToFormValues };

//# sourceMappingURL=mappers.js.map