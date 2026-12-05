"use client";
import { useCallback, useEffect, useState } from "react";
import { errorMessage, silentNotify } from "./types.js";
import { useLatestRef } from "../shell/useLatestRef.js";
// src/model-catalog/useSystemResources.ts
function useSystemResources(store, { pollIntervalMs = 1e4, notify = silentNotify } = {}) {
	const storeRef = useLatestRef(store);
	const [resources, setResources] = useState(null);
	const [running, setRunning] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [unloading, setUnloading] = useState(null);
	const refresh = useCallback(async () => {
		setLoading(true);
		try {
			const [nextResources, nextRunning] = await Promise.all([storeRef.current.getSystemResources(), storeRef.current.listRunningModels()]);
			setResources(nextResources);
			setRunning(nextRunning);
			setError(null);
		} catch (err) {
			setError(errorMessage(err, "No se pudieron cargar los recursos del sistema"));
		} finally {
			setLoading(false);
		}
	}, [storeRef]);
	useEffect(() => {
		refresh();
		if (!pollIntervalMs) return;
		const timer = setInterval(() => void refresh(), pollIntervalMs);
		return () => clearInterval(timer);
	}, [refresh, pollIntervalMs]);
	return {
		resources,
		running,
		loading,
		error,
		refresh,
		unload: useCallback(async (modelName) => {
			setUnloading(modelName);
			try {
				await storeRef.current.unloadRunningModel(modelName);
				notify("success", `Modelo ${modelName} descargado de memoria`);
				await refresh();
			} catch (err) {
				const message = errorMessage(err, "Error al descargar el modelo de memoria");
				setError(message);
				notify("error", message);
			} finally {
				setUnloading(null);
			}
		}, [
			notify,
			refresh,
			storeRef
		]),
		unloading
	};
}
export { useSystemResources };

//# sourceMappingURL=useSystemResources.js.map