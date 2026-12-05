"use client";
import { useCallback, useEffect, useState } from "react";
import { defaultDeleteConfirmMessage } from "./PersonaEditor.js";
import { defaultPersonaConfirm, errorMessage } from "./types.js";
import { useLatestRef } from "../shell/useLatestRef.js";
// src/persona-admin/usePersonaCollection.ts
function usePersonaCollection(store, { confirm = defaultPersonaConfirm, deleteConfirmMessage = defaultDeleteConfirmMessage } = {}) {
	const storeRef = useLatestRef(store);
	const [personas, setPersonas] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [removeError, setRemoveError] = useState(null);
	const reload = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			setPersonas(await storeRef.current.list());
		} catch (err) {
			setError(errorMessage(err, "Error al cargar las personas"));
		} finally {
			setLoading(false);
		}
	}, [storeRef]);
	useEffect(() => {
		reload();
	}, [reload]);
	const upsert = useCallback((persona) => {
		setPersonas((prev) => prev.some((p) => p.id === persona.id) ? prev.map((p) => p.id === persona.id ? persona : p) : [...prev, persona]);
	}, []);
	const forget = useCallback((personaId) => {
		setPersonas((prev) => prev.filter((p) => p.id !== personaId));
	}, []);
	return {
		personas,
		loading,
		error,
		reload,
		upsert,
		forget,
		remove: useCallback(async (persona) => {
			if (!await confirm(deleteConfirmMessage(persona))) return false;
			setRemoveError(null);
			try {
				await storeRef.current.remove(persona.id);
				forget(persona.id);
				return true;
			} catch (err) {
				setRemoveError(errorMessage(err, "Error al eliminar la persona"));
				return false;
			}
		}, [
			confirm,
			deleteConfirmMessage,
			forget,
			storeRef
		]),
		removeError,
		clearRemoveError: useCallback(() => setRemoveError(null), [])
	};
}
export { usePersonaCollection };

//# sourceMappingURL=usePersonaCollection.js.map