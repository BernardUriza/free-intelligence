"use client";
import { useCallback, useEffect, useState } from "react";
import { isPending } from "./audioArtifact.js";
// src/voice/useAudioQueue.ts
function useAudioQueue(opts) {
	const { store, adapter, onTranscribed, onError } = opts;
	const [artifacts, setArtifacts] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const loadFromStore = useCallback(async () => {
		try {
			const metas = (await store.list()).filter((a) => a.state !== "deleted").map(({ blob: _blob, ...meta }) => meta).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
			setArtifacts(metas);
		} catch {}
		setIsLoading(false);
	}, [store]);
	useEffect(() => {
		loadFromStore();
	}, [loadFromStore]);
	const patchLocal = useCallback((id, patch) => {
		setArtifacts((prev) => prev.map((a) => a.id === id ? {
			...a,
			...patch,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		} : a));
	}, []);
	const doTranscribe = useCallback(async (id) => {
		if (!adapter?.transcribe) {
			onError?.(id, "Adaptador de voz sin capacidad de transcripción.");
			return;
		}
		patchLocal(id, {
			state: "transcribing",
			errorMessage: void 0
		});
		await store.updateMeta(id, {
			state: "transcribing",
			errorMessage: void 0
		});
		const stored = await store.get(id);
		if (!stored) {
			patchLocal(id, {
				state: "failed",
				errorMessage: "Artefacto no encontrado."
			});
			onError?.(id, "Artefacto no encontrado.");
			return;
		}
		patchLocal(id, { state: "uploading" });
		await store.updateMeta(id, { state: "uploading" });
		try {
			const { text } = await adapter.transcribe(stored.blob);
			patchLocal(id, {
				state: "transcribed",
				transcript: text
			});
			await store.updateMeta(id, {
				state: "transcribed",
				transcript: text
			});
			onTranscribed?.(id, text);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Transcripción fallida.";
			patchLocal(id, {
				state: "failed",
				errorMessage: msg
			});
			await store.updateMeta(id, {
				state: "failed",
				errorMessage: msg
			});
			onError?.(id, msg);
		}
	}, [
		adapter,
		store,
		patchLocal,
		onTranscribed,
		onError
	]);
	const transcribeArtifact = useCallback(async (id) => {
		const a = artifacts.find((x) => x.id === id);
		if (!a || a.state !== "queued" && a.state !== "saved") return;
		await doTranscribe(id);
	}, [artifacts, doTranscribe]);
	const retryTranscription = useCallback(async (id) => {
		const a = artifacts.find((x) => x.id === id);
		if (!a || a.state !== "failed") return;
		await doTranscribe(id);
	}, [artifacts, doTranscribe]);
	const getPlaybackUrl = useCallback(async (id) => {
		const stored = await store.get(id);
		if (!stored?.blob || stored.blob.size === 0) return null;
		return URL.createObjectURL(stored.blob);
	}, [store]);
	const deleteArtifact = useCallback(async (id) => {
		await store.delete(id);
		setArtifacts((prev) => prev.filter((a) => a.id !== id));
	}, [store]);
	const archiveArtifact = useCallback(async (id) => {
		const a = artifacts.find((x) => x.id === id);
		if (!a || a.state !== "transcribed") return;
		patchLocal(id, { state: "archived" });
		await store.updateMeta(id, { state: "archived" });
	}, [
		artifacts,
		store,
		patchLocal
	]);
	const clearTranscribed = useCallback(async () => {
		const used = (a) => a.state === "transcribed" || a.state === "archived";
		const toDelete = artifacts.filter(used);
		await Promise.all(toDelete.map((a) => store.delete(a.id)));
		setArtifacts((prev) => prev.filter((a) => !used(a)));
	}, [artifacts, store]);
	const reload = useCallback(async () => {
		setIsLoading(true);
		await loadFromStore();
	}, [loadFromStore]);
	return {
		artifacts,
		totalBytes: artifacts.filter(isPending).reduce((s, a) => s + a.size, 0),
		isLoading,
		transcribeArtifact,
		retryTranscription,
		getPlaybackUrl,
		deleteArtifact,
		archiveArtifact,
		clearTranscribed,
		reload
	};
}
export { useAudioQueue };

//# sourceMappingURL=useAudioQueue.js.map