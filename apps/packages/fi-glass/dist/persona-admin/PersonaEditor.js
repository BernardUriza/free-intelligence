"use client";
import { useCallback, useEffect, useId, useState } from "react";
import { Brain, FileText, List, Loader2, Save, Settings, Trash2, X, Zap } from "lucide-react";
import { AdminAlert, AdminButton } from "../admin-kit/controls.js";
import { mapFormToUpdateRequest, mapPersonaToFormValues } from "./mappers.js";
import { PersonaExamplesTab, PersonaPromptTab, PersonaTestTab } from "./PersonaEditorTabs.js";
import { PersonaForm } from "./PersonaForm.js";
import { PersonaSheet } from "./PersonaSheet.js";
import { validatePersonaUpdate } from "./schema.js";
import { defaultPersonaConfirm, errorMessage } from "./types.js";
import { useLatestRef } from "../shell/useLatestRef.js";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// src/persona-admin/PersonaEditor.tsx
const TABS = [
	{
		value: "config",
		label: "Configuración",
		icon: Settings
	},
	{
		value: "prompt",
		label: "System Prompt",
		icon: FileText
	},
	{
		value: "examples",
		label: "Examples",
		icon: List
	},
	{
		value: "test",
		label: "Probar",
		icon: Zap
	}
];
const defaultDeleteConfirmMessage = (persona) => `¿Eliminar la persona "${persona.name}"? Esta acción no se puede deshacer.`;
function PersonaEditor({ personaId, open, onClose, onSaved, store, modelOptions, voiceOptions, hiddenFields = [], onDeleted, confirm = defaultPersonaConfirm, deleteConfirmMessage = defaultDeleteConfirmMessage, locale = "es-MX" }) {
	const titleId = useId();
	const [persona, setPersona] = useState(null);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(null);
	const [error, setError] = useState(null);
	const [fieldErrors, setFieldErrors] = useState({});
	const [tab, setTab] = useState("config");
	const storeRef = useLatestRef(store);
	const loadKey = open && personaId ? personaId : null;
	const [loadedKey, setLoadedKey] = useState(loadKey);
	if (loadKey !== loadedKey) {
		setLoadedKey(loadKey);
		if (loadKey) {
			setLoading(true);
			setError(null);
			setTab("config");
		}
	}
	useEffect(() => {
		if (!open || !personaId) return;
		let alive = true;
		storeRef.current.get(personaId).then((data) => alive && setPersona(data)).catch((err) => alive && setError(errorMessage(err, "Error al cargar la persona"))).finally(() => alive && setLoading(false));
		return () => {
			alive = false;
		};
	}, [
		open,
		personaId,
		storeRef
	]);
	const patch = useCallback((updates) => {
		setPersona((prev) => prev ? {
			...prev,
			...updates
		} : prev);
		setFieldErrors((prev) => Object.keys(prev).length ? {} : prev);
	}, []);
	const save = async () => {
		if (!persona) return;
		const validation = validatePersonaUpdate(mapPersonaToFormValues(persona));
		if (!validation.success || !validation.data) {
			const errors = validation.errors ?? {};
			setFieldErrors(errors);
			setError(Object.values(errors)[0] ?? "Revisa los campos");
			return;
		}
		setBusy("save");
		setError(null);
		try {
			onSaved(await store.update(personaId, mapFormToUpdateRequest(validation.data, hiddenFields)));
			onClose();
		} catch (err) {
			setError(errorMessage(err, "Error al guardar la persona"));
		} finally {
			setBusy(null);
		}
	};
	const remove = async () => {
		if (!persona || !store.remove || !onDeleted) return;
		if (!await confirm(deleteConfirmMessage(persona))) return;
		setBusy("delete");
		setError(null);
		try {
			await store.remove(personaId);
			onDeleted(personaId);
			onClose();
		} catch (err) {
			setError(errorMessage(err, "Error al eliminar la persona"));
		} finally {
			setBusy(null);
		}
	};
	if (!open) return null;
	const tabs = TABS.filter((t) => !(t.value === "examples" && hiddenFields.includes("examples")));
	const canDelete = Boolean(store.remove && onDeleted);
	return /* @__PURE__ */ jsx(PersonaSheet, {
		placement: "side",
		onDismiss: onClose,
		labelledBy: titleId,
		header: /* @__PURE__ */ jsxs(Fragment$1, { children: [
			/* @__PURE__ */ jsxs("div", {
				style: { minWidth: 0 },
				children: [/* @__PURE__ */ jsxs("h2", {
					id: titleId,
					className: "fi-persona-title",
					children: [/* @__PURE__ */ jsx(Brain, {
						size: 22,
						"aria-hidden": "true"
					}), persona ? `Editar persona: ${persona.name}` : "Editar persona"]
				}), persona?.version !== void 0 || persona?.last_updated ? /* @__PURE__ */ jsxs("p", {
					className: "fi-persona-subtitle",
					children: [persona?.version !== void 0 ? `Versión ${persona.version}` : null, persona?.last_updated ? ` · Última actualización: ${new Date(persona.last_updated).toLocaleDateString(locale)}` : null]
				}) : null]
			}),
			/* @__PURE__ */ jsx(AdminButton, {
				variant: "ghost",
				iconOnly: true,
				icon: X,
				onClick: onClose,
				"aria-label": "Cerrar"
			}),
			persona ? /* @__PURE__ */ jsx("div", {
				className: "fi-persona-tabs",
				role: "tablist",
				children: tabs.map((t) => /* @__PURE__ */ jsx(AdminButton, {
					role: "tab",
					className: "fi-persona-tab",
					variant: "ghost",
					icon: t.icon,
					"aria-selected": tab === t.value,
					onClick: () => setTab(t.value),
					children: t.label
				}, t.value))
			}) : null
		] }),
		footer: persona ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
			className: "fi-persona-actions",
			children: canDelete ? /* @__PURE__ */ jsx(AdminButton, {
				variant: "danger",
				icon: Trash2,
				loading: busy === "delete",
				disabled: busy !== null,
				onClick: () => void remove(),
				children: "Eliminar"
			}) : null
		}), /* @__PURE__ */ jsxs("div", {
			className: "fi-persona-actions",
			children: [/* @__PURE__ */ jsx(AdminButton, {
				onClick: onClose,
				disabled: busy !== null,
				children: "Cancelar"
			}), /* @__PURE__ */ jsx(AdminButton, {
				variant: "primary",
				icon: Save,
				loading: busy === "save",
				disabled: busy !== null,
				onClick: () => void save(),
				children: "Guardar cambios"
			})]
		})] }) : void 0,
		children: loading ? /* @__PURE__ */ jsx("div", {
			className: "fi-persona-empty",
			"aria-busy": "true",
			children: /* @__PURE__ */ jsx(Loader2, {
				size: 32,
				className: "fi-admin-spin",
				"aria-label": "Cargando"
			})
		}) : /* @__PURE__ */ jsxs("div", {
			className: "fi-persona-stack",
			children: [
				error ? /* @__PURE__ */ jsx(AdminAlert, { children: error }) : null,
				persona && tab === "config" ? /* @__PURE__ */ jsx(PersonaForm, {
					mode: "edit",
					personaId: persona.id,
					value: mapPersonaToFormValues(persona),
					onChange: (v) => patch(v),
					modelOptions,
					voiceOptions,
					hiddenFields,
					errors: fieldErrors,
					showSystemPrompt: false
				}) : null,
				persona && tab === "prompt" ? /* @__PURE__ */ jsx(PersonaPromptTab, {
					persona,
					onChange: patch
				}) : null,
				persona && tab === "examples" ? /* @__PURE__ */ jsx(PersonaExamplesTab, {
					persona,
					onChange: patch
				}) : null,
				persona && tab === "test" ? /* @__PURE__ */ jsx(PersonaTestTab, {
					personaId: persona.id,
					store
				}) : null
			]
		})
	});
}
export { PersonaEditor, defaultDeleteConfirmMessage };

//# sourceMappingURL=PersonaEditor.js.map