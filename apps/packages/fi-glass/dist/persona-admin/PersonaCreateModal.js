"use client";
import { useCallback, useId, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { AdminAlert, AdminButton } from "../admin-kit/controls.js";
import { mapFormToCreateRequest } from "./mappers.js";
import { PersonaForm } from "./PersonaForm.js";
import { PersonaSheet } from "./PersonaSheet.js";
import { DEFAULT_PERSONA_VALUES, validatePersonaCreate } from "./schema.js";
import { errorMessage } from "./types.js";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// src/persona-admin/PersonaCreateModal.tsx
function startingValues(initialValues, modelOptions, voiceOptions) {
	const values = {
		...DEFAULT_PERSONA_VALUES,
		...initialValues
	};
	const firstModel = modelOptions[0];
	if (!initialValues?.model && firstModel && !modelOptions.some((o) => o.value === values.model)) values.model = firstModel.value;
	if (initialValues?.voice === void 0 && !voiceOptions.some((o) => o.value === values.voice)) values.voice = null;
	return values;
}
function PersonaCreateModal({ open, onOpenChange, store, onCreated, modelOptions, voiceOptions = [], hiddenFields = [], initialValues, renderExtraFields, validateExtra, title = "Crear nueva persona", subtitle = "Define una nueva personalidad de IA", submitLabel = "Crear persona" }) {
	const titleId = useId();
	const [values, setValues] = useState(() => startingValues(initialValues, modelOptions, voiceOptions));
	const [errors, setErrors] = useState({});
	const [creating, setCreating] = useState(false);
	const [apiError, setApiError] = useState(null);
	const [wasOpen, setWasOpen] = useState(open);
	if (open !== wasOpen) {
		setWasOpen(open);
		if (open) {
			setValues(startingValues(initialValues, modelOptions, voiceOptions));
			setErrors({});
			setApiError(null);
		}
	}
	const close = useCallback(() => {
		if (!creating) onOpenChange(false);
	}, [creating, onOpenChange]);
	const submit = useCallback(async () => {
		const validation = validatePersonaCreate(values);
		if (!validation.success || !validation.data) {
			setErrors(validation.errors ?? {});
			return;
		}
		const extraError = validateExtra?.() ?? null;
		if (extraError) {
			setApiError(extraError);
			return;
		}
		setErrors({});
		setApiError(null);
		setCreating(true);
		try {
			onCreated(await store.create(mapFormToCreateRequest(validation.data, hiddenFields)));
			onOpenChange(false);
		} catch (err) {
			setApiError(errorMessage(err, "Error inesperado al crear la persona"));
		} finally {
			setCreating(false);
		}
	}, [
		values,
		validateExtra,
		store,
		hiddenFields,
		onCreated,
		onOpenChange
	]);
	const change = useCallback((next) => {
		setValues(next);
		setErrors((prev) => Object.keys(prev).length ? {} : prev);
	}, []);
	if (!open) return null;
	return /* @__PURE__ */ jsx(PersonaSheet, {
		onDismiss: close,
		labelledBy: titleId,
		header: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("h2", {
			id: titleId,
			className: "fi-persona-title",
			children: [/* @__PURE__ */ jsx(Sparkles, {
				size: 20,
				"aria-hidden": "true"
			}), title]
		}), /* @__PURE__ */ jsx("p", {
			className: "fi-persona-subtitle",
			children: subtitle
		})] }), /* @__PURE__ */ jsx(AdminButton, {
			variant: "ghost",
			iconOnly: true,
			icon: X,
			onClick: close,
			disabled: creating,
			"aria-label": "Cerrar"
		})] }),
		footer: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("p", {
			className: "fi-persona-subtitle",
			children: [/* @__PURE__ */ jsx("span", {
				className: "fi-persona-required",
				children: "*"
			}), " Campos requeridos"]
		}), /* @__PURE__ */ jsxs("div", {
			className: "fi-persona-actions",
			children: [/* @__PURE__ */ jsx(AdminButton, {
				onClick: close,
				disabled: creating,
				children: "Cancelar"
			}), /* @__PURE__ */ jsx(AdminButton, {
				variant: "primary",
				icon: Sparkles,
				loading: creating,
				disabled: creating,
				onClick: () => void submit(),
				children: creating ? "Creando..." : submitLabel
			})]
		})] }),
		children: /* @__PURE__ */ jsxs("form", {
			className: "fi-persona-stack",
			onSubmit: (e) => {
				e.preventDefault();
				submit();
			},
			children: [
				renderExtraFields?.(),
				/* @__PURE__ */ jsx(PersonaForm, {
					value: values,
					onChange: change,
					mode: "create",
					modelOptions,
					voiceOptions,
					hiddenFields,
					disabled: creating,
					errors,
					showExamplesSummary: true
				}),
				apiError ? /* @__PURE__ */ jsx(AdminAlert, { children: apiError }) : null
			]
		})
	});
}
export { PersonaCreateModal };

//# sourceMappingURL=PersonaCreateModal.js.map