"use client";
import { useCallback, useId, useState } from "react";
import { X } from "lucide-react";
import { AdminAlert, AdminButton } from "../admin-kit/controls.js";
import { ModelSheet } from "./ModelSheet.js";
import { COST_TIER_INFO, PROVIDER_INFO } from "./format.js";
import { errorMessage } from "./types.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/model-catalog/LLMModelFormSheet.tsx
function initialValues(model) {
	return {
		id: model?.id ?? "",
		label: model?.label ?? "",
		provider: model?.provider ?? "openai",
		cost_tier: model?.cost_tier ?? "medium",
		max_tokens: model?.max_tokens ?? 4096,
		context_window: model?.context_window ?? 128e3,
		is_active: model?.is_active ?? true,
		description: model?.description ?? ""
	};
}
function sanitizeModelId(value) {
	return value.toLowerCase().replace(/\s/g, "-");
}
function LLMModelFormSheet({ model, store, onClose, onSaved }) {
	const isCreate = !model;
	const titleId = useId();
	const fieldId = useId();
	const [values, setValues] = useState(() => initialValues(model));
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState(null);
	const set = useCallback((key, value) => {
		setValues((prev) => ({
			...prev,
			[key]: value
		}));
	}, []);
	const submit = async (e) => {
		e.preventDefault();
		if (isCreate && !values.id.trim()) return setError("El ID del modelo es requerido");
		if (!values.label.trim()) return setError("El label es requerido");
		setSaving(true);
		setError(null);
		try {
			const { id: _id, ...update } = values;
			onSaved(model ? await store.updateModel(model.id, update) : await store.createModel(values));
			onClose();
		} catch (err) {
			setError(errorMessage(err, "Error al guardar"));
		} finally {
			setSaving(false);
		}
	};
	const f = (name) => `${fieldId}-${name}`;
	return /* @__PURE__ */ jsx(ModelSheet, {
		onDismiss: onClose,
		labelledBy: titleId,
		header: /* @__PURE__ */ jsxs("div", {
			className: "fi-admin-head-row",
			children: [/* @__PURE__ */ jsx("h2", {
				id: titleId,
				className: "fi-mc-title",
				children: isCreate ? "Nuevo modelo LLM" : "Editar modelo"
			}), /* @__PURE__ */ jsx(AdminButton, {
				variant: "ghost",
				iconOnly: true,
				icon: X,
				"aria-label": "Cerrar",
				onClick: onClose
			})]
		}),
		children: /* @__PURE__ */ jsxs("form", {
			className: "fi-mc-stack",
			onSubmit: submit,
			noValidate: true,
			children: [
				isCreate ? /* @__PURE__ */ jsxs("div", {
					className: "fi-mc-field",
					children: [
						/* @__PURE__ */ jsx("label", {
							className: "fi-mc-label",
							htmlFor: f("id"),
							children: "ID del modelo *"
						}),
						/* @__PURE__ */ jsx("input", {
							id: f("id"),
							className: "fi-mc-input fi-mc-mono",
							value: values.id,
							placeholder: "gpt-4o-mini",
							onChange: (e) => set("id", sanitizeModelId(e.target.value))
						}),
						/* @__PURE__ */ jsx("p", {
							className: "fi-mc-hint",
							children: "Identificador único (sin espacios, minúsculas)"
						})
					]
				}) : null,
				/* @__PURE__ */ jsxs("div", {
					className: "fi-mc-field",
					children: [/* @__PURE__ */ jsx("label", {
						className: "fi-mc-label",
						htmlFor: f("label"),
						children: "Label (nombre visible) *"
					}), /* @__PURE__ */ jsx("input", {
						id: f("label"),
						className: "fi-mc-input",
						value: values.label,
						placeholder: "GPT-4o Mini (Balance, $$)",
						onChange: (e) => set("label", e.target.value)
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "fi-mc-grid2",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-field",
						children: [/* @__PURE__ */ jsx("label", {
							className: "fi-mc-label",
							htmlFor: f("provider"),
							children: "Proveedor"
						}), /* @__PURE__ */ jsx("select", {
							id: f("provider"),
							className: "fi-mc-input",
							value: values.provider,
							onChange: (e) => set("provider", e.target.value),
							children: Object.keys(PROVIDER_INFO).map((key) => /* @__PURE__ */ jsx("option", {
								value: key,
								children: PROVIDER_INFO[key].label
							}, key))
						})]
					}), /* @__PURE__ */ jsxs("div", {
						className: "fi-mc-field",
						children: [/* @__PURE__ */ jsx("label", {
							className: "fi-mc-label",
							htmlFor: f("cost"),
							children: "Nivel de costo"
						}), /* @__PURE__ */ jsx("select", {
							id: f("cost"),
							className: "fi-mc-input",
							value: values.cost_tier,
							onChange: (e) => set("cost_tier", e.target.value),
							children: Object.keys(COST_TIER_INFO).map((key) => /* @__PURE__ */ jsxs("option", {
								value: key,
								children: [
									COST_TIER_INFO[key].symbol,
									" ",
									COST_TIER_INFO[key].label
								]
							}, key))
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "fi-mc-grid2",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-field",
						children: [/* @__PURE__ */ jsx("label", {
							className: "fi-mc-label",
							htmlFor: f("max"),
							children: "Max tokens (output)"
						}), /* @__PURE__ */ jsx("input", {
							id: f("max"),
							type: "number",
							inputMode: "numeric",
							className: "fi-mc-input",
							min: 1,
							max: 1e6,
							value: values.max_tokens,
							onChange: (e) => set("max_tokens", parseInt(e.target.value, 10) || 0)
						})]
					}), /* @__PURE__ */ jsxs("div", {
						className: "fi-mc-field",
						children: [/* @__PURE__ */ jsx("label", {
							className: "fi-mc-label",
							htmlFor: f("ctx"),
							children: "Ventana de contexto"
						}), /* @__PURE__ */ jsx("input", {
							id: f("ctx"),
							type: "number",
							inputMode: "numeric",
							className: "fi-mc-input",
							min: 1024,
							max: 2e6,
							value: values.context_window,
							onChange: (e) => set("context_window", parseInt(e.target.value, 10) || 0)
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "fi-mc-field",
					children: [/* @__PURE__ */ jsx("label", {
						className: "fi-mc-label",
						htmlFor: f("desc"),
						children: "Descripción"
					}), /* @__PURE__ */ jsx("textarea", {
						id: f("desc"),
						className: "fi-mc-input",
						rows: 2,
						placeholder: "Descripción del modelo y casos de uso...",
						value: values.description ?? "",
						onChange: (e) => set("description", e.target.value)
					})]
				}),
				/* @__PURE__ */ jsxs("label", {
					className: "fi-mc-check",
					children: [/* @__PURE__ */ jsx("input", {
						type: "checkbox",
						checked: values.is_active,
						onChange: (e) => set("is_active", e.target.checked)
					}), "Modelo activo (disponible para selección)"]
				}),
				error ? /* @__PURE__ */ jsx(AdminAlert, { children: error }) : null,
				/* @__PURE__ */ jsxs("div", {
					className: "fi-mc-grid2",
					children: [/* @__PURE__ */ jsx(AdminButton, {
						onClick: onClose,
						children: "Cancelar"
					}), /* @__PURE__ */ jsx(AdminButton, {
						type: "submit",
						variant: "primary",
						loading: saving,
						disabled: saving,
						children: isCreate ? "Crear modelo" : "Guardar cambios"
					})]
				})
			]
		})
	});
}
export { LLMModelFormSheet, sanitizeModelId };

//# sourceMappingURL=LLMModelFormSheet.js.map