"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { defaultModelCatalogConfirm, errorMessage, silentNotify } from "./types.js";
import { useLatestRef } from "../shell/useLatestRef.js";
// src/model-catalog/useLLMModels.ts
const defaultDeactivateMessage = (model) => `¿Eliminar el modelo "${model.id}"?\n\nEl modelo será desactivado y dejará de estar disponible para las personas.`;
function useLLMModels(store, { confirm = defaultModelCatalogConfirm, notify = silentNotify, deactivateConfirmMessage = defaultDeactivateMessage } = {}) {
	const storeRef = useLatestRef(store);
	const [models, setModels] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [actionError, setActionError] = useState(null);
	const [selectedId, setSelectedId] = useState(null);
	const [includeInactive, setIncludeInactive] = useState(false);
	const [provider, setProvider] = useState("");
	const requestSeq = useRef(0);
	const reload = useCallback(async () => {
		const seq = ++requestSeq.current;
		setLoading(true);
		setError(null);
		try {
			const list = await storeRef.current.listModels({
				includeInactive,
				provider: provider || void 0
			});
			if (seq === requestSeq.current) setModels(list);
		} catch (err) {
			if (seq === requestSeq.current) setError(errorMessage(err, "Error al cargar los modelos"));
		} finally {
			if (seq === requestSeq.current) setLoading(false);
		}
	}, [
		includeInactive,
		provider,
		storeRef
	]);
	useEffect(() => {
		reload();
	}, [reload]);
	const replace = useCallback((model) => {
		setModels((prev) => prev.some((m) => m.id === model.id) ? prev.map((m) => m.id === model.id ? model : m) : [...prev, model]);
	}, []);
	const fail = useCallback((err, fallback) => {
		const message = errorMessage(err, fallback);
		setActionError(message);
		notify("error", message);
	}, [notify]);
	return {
		models,
		loading,
		error,
		reload,
		selectedId,
		setSelectedId,
		includeInactive,
		setIncludeInactive,
		provider,
		setProvider,
		upsert: replace,
		deactivate: useCallback(async (model) => {
			if (!await confirm(deactivateConfirmMessage(model))) return false;
			setActionError(null);
			try {
				await storeRef.current.deactivateModel(model.id);
				setModels((prev) => prev.map((m) => m.id === model.id ? {
					...m,
					is_active: false
				} : m));
				setSelectedId((current) => current === model.id ? null : current);
				notify("success", "Modelo desactivado correctamente");
				return true;
			} catch (err) {
				fail(err, "Error al eliminar el modelo");
				return false;
			}
		}, [
			confirm,
			deactivateConfirmMessage,
			storeRef,
			notify,
			fail
		]),
		toggleActive: useCallback(async (model) => {
			setActionError(null);
			try {
				const updated = await storeRef.current.updateModel(model.id, { is_active: !model.is_active });
				replace(updated);
				notify("success", updated.is_active ? "Modelo activado" : "Modelo desactivado");
			} catch (err) {
				fail(err, "Error al cambiar el estado del modelo");
			}
		}, [
			storeRef,
			replace,
			notify,
			fail
		]),
		actionError,
		clearActionError: useCallback(() => setActionError(null), [])
	};
}
export { defaultDeactivateMessage, useLLMModels };

//# sourceMappingURL=useLLMModels.js.map