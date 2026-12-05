"use client";
import { useCallback, useRef, useState } from "react";
import { useLatestRef } from "../shell/useLatestRef.js";
// src/composer/useComposerImages.ts
/**
* fi-glass · useComposerImages — image-attachment state for a chat composer
* (OG118-IMAGE-UPLOAD-1, ChatGPT parity: attach / paste an image, preview it
* as a chip, send it with the message).
*
* Framework-first (DD-002-LESSON): picking, validating, downscaling and
* base64-encoding an image is a reusable conversation capability, so it lives
* here — the consumer only flips the surface's `imageAttachments` switch. The
* hook is transport-free: it produces `MessageImage`s ({mediaType, data}); the
* app's AgentHook decides how they travel.
*
* Size discipline: attached images persist base64-inline in the conversation
* record, so big camera photos are DOWNSCALED client-side (canvas, max side
* 2048px, JPEG) before encoding. Small files pass through unchanged (a PNG
* screenshot keeps its type/transparency). Anything that still exceeds the
* hard cap after downscaling is rejected loudly via `onError`.
*/
/** Media types the pipeline accepts end-to-end (mirrors the server allowlist). */
const COMPOSER_IMAGE_MEDIA_TYPES = [
	"image/jpeg",
	"image/png",
	"image/webp",
	"image/gif"
];
/** Picker filter string for the file input. */
const COMPOSER_IMAGE_ACCEPT = COMPOSER_IMAGE_MEDIA_TYPES.join(",");
/** Default maximum images per message (mirrors the server cap). */
const DEFAULT_MAX_IMAGES = 4;
/** Files at or under this size are encoded as-is (no canvas round-trip). */
const PASSTHROUGH_BYTES = 15e5;
/** Longest side after a downscale. */
const MAX_SIDE_PX = 2048;
const JPEG_QUALITY = .85;
/** Hard cap on the encoded base64 payload of ONE image (~3 MB decoded). */
const MAX_ENCODED_CHARS = 4194304;
function readAsDataUrl(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(reader.error ?? /* @__PURE__ */ new Error("read failed"));
		reader.readAsDataURL(file);
	});
}
function splitDataUrl(dataUrl) {
	const [, mediaType, data] = /^data:([^;,]+);base64,(.+)$/.exec(dataUrl) ?? [];
	return mediaType && data ? {
		mediaType,
		data
	} : null;
}
/**
* Downscale via canvas to {@link MAX_SIDE_PX} and re-encode as JPEG. Returns
* null when the environment lacks the drawing APIs (SSR, jsdom) — the caller
* then rejects the file instead of sending an oversized payload.
*/
async function downscale(file) {
	if (typeof document === "undefined" || typeof createImageBitmap !== "function") return null;
	let bitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		return null;
	}
	try {
		const scale = Math.min(1, MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height));
		const canvas = document.createElement("canvas");
		canvas.width = Math.max(1, Math.round(bitmap.width * scale));
		canvas.height = Math.max(1, Math.round(bitmap.height * scale));
		const ctx = canvas.getContext("2d");
		if (!ctx) return null;
		ctx.fillStyle = "#fff";
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
		return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
	} finally {
		bitmap.close();
	}
}
let nextDraftId = 0;
function useComposerImages(options = {}) {
	const { maxImages = 4, onError } = options;
	const [drafts, setDrafts] = useState([]);
	const draftsRef = useLatestRef(drafts);
	const onErrorRef = useLatestRef(onError);
	const [pendingEncodes, setPendingEncodes] = useState(0);
	const generation = useRef(0);
	const addFiles = useCallback(async (files) => {
		const born = generation.current;
		setPendingEncodes((n) => n + 1);
		try {
			let count = draftsRef.current.length;
			for (const file of files) {
				if (born !== generation.current) return;
				if (!COMPOSER_IMAGE_MEDIA_TYPES.includes(file.type)) {
					onErrorRef.current?.("Solo imágenes JPEG, PNG, WebP o GIF.");
					continue;
				}
				if (count >= maxImages) {
					onErrorRef.current?.(`Máximo ${maxImages} imágenes por mensaje.`);
					return;
				}
				let dataUrl;
				try {
					if (file.size <= PASSTHROUGH_BYTES) dataUrl = await readAsDataUrl(file);
					else {
						const scaled = await downscale(file);
						if (!scaled) {
							onErrorRef.current?.(`La imagen "${file.name}" es muy grande y no se pudo reducir aquí. Usa una más pequeña.`);
							continue;
						}
						dataUrl = scaled;
					}
				} catch {
					onErrorRef.current?.(`No se pudo leer la imagen "${file.name}".`);
					continue;
				}
				const parts = splitDataUrl(dataUrl);
				if (!parts || parts.data.length > MAX_ENCODED_CHARS) {
					onErrorRef.current?.(`La imagen "${file.name}" sigue siendo muy pesada después de reducirla.`);
					continue;
				}
				const draft = {
					id: `img-${++nextDraftId}`,
					mediaType: parts.mediaType,
					data: parts.data,
					dataUrl,
					name: file.name || "imagen"
				};
				if (born !== generation.current) return;
				count += 1;
				setDrafts((prev) => prev.length >= maxImages ? prev : [...prev, draft]);
			}
		} finally {
			setPendingEncodes((n) => n - 1);
		}
	}, [
		draftsRef,
		maxImages,
		onErrorRef
	]);
	const remove = useCallback((id) => {
		setDrafts((prev) => prev.filter((d) => d.id !== id));
	}, []);
	const clear = useCallback(() => {
		generation.current += 1;
		setDrafts([]);
	}, []);
	const restore = useCallback((images) => {
		generation.current += 1;
		setDrafts(images.slice(0, maxImages).map((image) => ({
			id: `img-${++nextDraftId}`,
			mediaType: image.mediaType,
			data: image.data,
			dataUrl: `data:${image.mediaType};base64,${image.data}`,
			name: "imagen"
		})));
	}, [maxImages]);
	const toMessageImages = useCallback(() => draftsRef.current.map((d) => ({
		mediaType: d.mediaType,
		data: d.data
	})), [draftsRef]);
	const handlePaste = useCallback((event) => {
		const items = event.clipboardData?.items;
		if (!items) return false;
		const files = [];
		for (const item of Array.from(items)) if (item.kind === "file" && item.type.startsWith("image/")) {
			const file = item.getAsFile();
			if (file) files.push(file);
		}
		if (files.length === 0) return false;
		addFiles(files);
		return true;
	}, [addFiles]);
	return {
		drafts,
		addFiles,
		encoding: pendingEncodes > 0,
		remove,
		clear,
		restore,
		toMessageImages,
		handlePaste
	};
}
export { COMPOSER_IMAGE_ACCEPT, COMPOSER_IMAGE_MEDIA_TYPES, DEFAULT_MAX_IMAGES, useComposerImages };

//# sourceMappingURL=useComposerImages.js.map