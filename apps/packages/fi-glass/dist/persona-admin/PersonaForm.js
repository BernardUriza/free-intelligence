"use client";
import { useCallback, useId } from "react";
import { Cpu, Mic } from "lucide-react";
import { FieldError, FieldLabel, OptionSelect } from "./controls.js";
import { PERSONA_FIELD_CONSTRAINTS } from "./schema.js";
import { FI_PERSONA_ROOT_CLASS, usePersonaAdminStyle } from "./personaAdminStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/persona-admin/PersonaForm.tsx
function generateIdFromName(name) {
	return name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s]/g, "").trim().replace(/\s+/g, "_").replace(/^[^a-z]+/, "").slice(0, PERSONA_FIELD_CONSTRAINTS.id.max);
}
function temperatureLabel(t) {
	if (t < .3) return "Determinístico";
	if (t < .7) return "Balanceado";
	return "Creativo";
}
function PersonaForm({ value, onChange, mode, modelOptions, voiceOptions = [], hiddenFields = [], disabled = false, errors = {}, personaId, showSystemPrompt = true, showExamplesSummary = false, noVoiceLabel = "Sin voz (Solo texto)" }) {
	usePersonaAdminStyle();
	const uid = useId();
	const fid = (name) => `${uid}-${name}`;
	const isCreate = mode === "create";
	const form = value;
	const hidden = new Set(hiddenFields);
	const set = useCallback((field, next) => {
		onChange({
			...value,
			[field]: next
		});
	}, [value, onChange]);
	const setName = useCallback((name) => {
		if (!isCreate) return onChange({
			...value,
			name
		});
		const current = form.id ?? "";
		const derived = !current || current === generateIdFromName(form.name ?? "");
		onChange({
			...value,
			name,
			...derived ? { id: generateIdFromName(name) } : {}
		});
	}, [
		value,
		onChange,
		isCreate,
		form.id,
		form.name
	]);
	const invalid = (field) => errors[field] ? true : void 0;
	const describedBy = (field) => errors[field] ? fid(`${field}-error`) : void 0;
	const temperature = form.temperature ?? .7;
	return /* @__PURE__ */ jsxs("div", {
		className: `${FI_PERSONA_ROOT_CLASS} fi-persona-stack`,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "fi-persona-grid",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "fi-persona-field",
					children: [
						/* @__PURE__ */ jsx(FieldLabel, {
							htmlFor: fid("name"),
							required: true,
							children: "Nombre"
						}),
						/* @__PURE__ */ jsx("input", {
							id: fid("name"),
							className: "fi-persona-input",
							type: "text",
							value: form.name ?? "",
							onChange: (e) => setName(e.target.value),
							placeholder: "Ej: Asistente de Nutrición",
							disabled,
							maxLength: PERSONA_FIELD_CONSTRAINTS.name.max,
							"aria-invalid": invalid("name"),
							"aria-describedby": describedBy("name")
						}),
						/* @__PURE__ */ jsx(FieldError, {
							id: fid("name-error"),
							error: errors.name
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "fi-persona-field",
					children: [
						/* @__PURE__ */ jsx(FieldLabel, {
							htmlFor: fid("id"),
							required: isCreate,
							children: "ID único"
						}),
						/* @__PURE__ */ jsx("input", {
							id: fid("id"),
							className: "fi-persona-input fi-persona-mono",
							type: "text",
							value: isCreate ? form.id ?? "" : personaId ?? "",
							onChange: (e) => set("id", e.target.value.toLowerCase()),
							placeholder: "ej: nutrition_assistant",
							disabled: disabled || !isCreate,
							readOnly: !isCreate,
							maxLength: PERSONA_FIELD_CONSTRAINTS.id.max,
							"aria-invalid": invalid("id"),
							"aria-describedby": describedBy("id")
						}),
						/* @__PURE__ */ jsx(FieldError, {
							id: fid("id-error"),
							error: errors.id
						})
					]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "fi-persona-field",
				children: [
					/* @__PURE__ */ jsx(FieldLabel, {
						htmlFor: fid("description"),
						required: true,
						children: "Descripción"
					}),
					/* @__PURE__ */ jsx("textarea", {
						id: fid("description"),
						className: "fi-persona-input",
						rows: 2,
						value: form.description ?? "",
						onChange: (e) => set("description", e.target.value),
						placeholder: "Describe el propósito y comportamiento de esta persona...",
						disabled,
						maxLength: PERSONA_FIELD_CONSTRAINTS.description.max,
						"aria-invalid": invalid("description"),
						"aria-describedby": describedBy("description")
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "fi-persona-hint",
						children: [/* @__PURE__ */ jsx(FieldError, {
							id: fid("description-error"),
							error: errors.description
						}), /* @__PURE__ */ jsxs("span", { children: [
							(form.description ?? "").length,
							"/",
							PERSONA_FIELD_CONSTRAINTS.description.max
						] })]
					})
				]
			}),
			showSystemPrompt ? /* @__PURE__ */ jsxs("div", {
				className: "fi-persona-field",
				children: [
					/* @__PURE__ */ jsx(FieldLabel, {
						htmlFor: fid("system_prompt"),
						required: true,
						children: "System Prompt"
					}),
					/* @__PURE__ */ jsx("textarea", {
						id: fid("system_prompt"),
						className: "fi-persona-input fi-persona-mono",
						rows: 5,
						value: form.system_prompt ?? "",
						onChange: (e) => set("system_prompt", e.target.value),
						placeholder: "Eres un asistente especializado en...",
						disabled,
						maxLength: PERSONA_FIELD_CONSTRAINTS.system_prompt.max,
						"aria-invalid": invalid("system_prompt"),
						"aria-describedby": describedBy("system_prompt")
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "fi-persona-hint",
						children: [/* @__PURE__ */ jsx(FieldError, {
							id: fid("system_prompt-error"),
							error: errors.system_prompt
						}), /* @__PURE__ */ jsxs("span", { children: [(form.system_prompt ?? "").length, " caracteres"] })]
					})
				]
			}) : null,
			/* @__PURE__ */ jsxs("div", {
				className: "fi-persona-grid",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "fi-persona-field",
					children: [
						/* @__PURE__ */ jsx(FieldLabel, {
							htmlFor: fid("model"),
							icon: Cpu,
							children: "Modelo"
						}),
						/* @__PURE__ */ jsx(OptionSelect, {
							id: fid("model"),
							value: form.model ?? "",
							options: modelOptions,
							onChange: (v) => set("model", v),
							disabled,
							ariaInvalid: !!errors.model
						}),
						/* @__PURE__ */ jsx(FieldError, { error: errors.model })
					]
				}), hidden.has("voice") ? null : /* @__PURE__ */ jsxs("div", {
					className: "fi-persona-field",
					children: [
						/* @__PURE__ */ jsx(FieldLabel, {
							htmlFor: fid("voice"),
							icon: Mic,
							children: "Voz TTS"
						}),
						/* @__PURE__ */ jsx(OptionSelect, {
							id: fid("voice"),
							value: form.voice ?? "",
							options: voiceOptions,
							onChange: (v) => set("voice", v || null),
							disabled,
							emptyLabel: noVoiceLabel
						}),
						/* @__PURE__ */ jsx(FieldError, { error: errors.voice })
					]
				})]
			}),
			hidden.has("temperature") && hidden.has("max_tokens") ? null : /* @__PURE__ */ jsxs("div", {
				className: "fi-persona-grid",
				children: [hidden.has("temperature") ? null : /* @__PURE__ */ jsxs("div", {
					className: "fi-persona-field",
					children: [
						/* @__PURE__ */ jsxs(FieldLabel, {
							htmlFor: fid("temperature"),
							children: [
								"Temperatura: ",
								temperature.toFixed(2),
								" (",
								temperatureLabel(temperature),
								")"
							]
						}),
						/* @__PURE__ */ jsx("input", {
							id: fid("temperature"),
							className: "fi-persona-range",
							type: "range",
							min: PERSONA_FIELD_CONSTRAINTS.temperature.min,
							max: PERSONA_FIELD_CONSTRAINTS.temperature.max,
							step: PERSONA_FIELD_CONSTRAINTS.temperature.step,
							value: temperature,
							onChange: (e) => set("temperature", parseFloat(e.target.value)),
							disabled
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "fi-persona-hint",
							children: [/* @__PURE__ */ jsx("span", { children: "Preciso" }), /* @__PURE__ */ jsx("span", { children: "Creativo" })]
						}),
						/* @__PURE__ */ jsx(FieldError, { error: errors.temperature })
					]
				}), hidden.has("max_tokens") ? null : /* @__PURE__ */ jsxs("div", {
					className: "fi-persona-field",
					children: [
						/* @__PURE__ */ jsx(FieldLabel, {
							htmlFor: fid("max_tokens"),
							children: "Max tokens"
						}),
						/* @__PURE__ */ jsx("input", {
							id: fid("max_tokens"),
							className: "fi-persona-input",
							type: "number",
							inputMode: "numeric",
							min: PERSONA_FIELD_CONSTRAINTS.max_tokens.min,
							max: PERSONA_FIELD_CONSTRAINTS.max_tokens.max,
							step: PERSONA_FIELD_CONSTRAINTS.max_tokens.step,
							value: form.max_tokens ?? 2048,
							onChange: (e) => set("max_tokens", parseInt(e.target.value, 10) || 0),
							disabled,
							"aria-invalid": invalid("max_tokens")
						}),
						/* @__PURE__ */ jsx(FieldError, { error: errors.max_tokens })
					]
				})]
			}),
			showExamplesSummary && !hidden.has("examples") && (form.examples?.length ?? 0) > 0 ? /* @__PURE__ */ jsxs("p", {
				className: "fi-persona-hint",
				children: [form.examples?.length, " ejemplo(s) configurado(s)"]
			}) : null
		]
	});
}
export { PersonaForm, generateIdFromName };

//# sourceMappingURL=PersonaForm.js.map