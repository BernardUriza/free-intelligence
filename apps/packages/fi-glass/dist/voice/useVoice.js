"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLatestRef } from "../shell/useLatestRef.js";
// src/voice/useVoice.ts
/**
* fi-glass · useVoice — TTS orchestration that consumes a VoiceAdapter.
*
* Drop-in compatible with aurity's former useAudioPlayer (same return shape),
* but every synthesis goes through `adapter.synthesize` instead of a hardcoded
* endpoint. fi-glass stays backend-agnostic; the app's adapter owns the I/O,
* auth, provider routing and any state-machine/consent logic INSIDE synthesize.
*
* Resolves AudioSource transparently: a Blob is object-URL'd, a { url } is used
* as-is (keeps streaming TTS open).
*
* B3-VOICE-FIGLASS-6 — single-flight: while a synthesis is in flight, further
* generateAudio/changeVoice calls are IGNORED. The daily-driver audit caught the
* cost bug this guards: TTS latency is seconds, the SpeakButton gave no busy
* feedback, and every extra click fired another PAID provider request (~50 spam
* clicks = ~50 synthesis charges). The ref-based guard is synchronous, so even
* same-tick double-clicks collapse to one request.
*
* B3-VOICE-FIGLASS-7 — session synthesis cache: re-asking for the SAME text+voice
* no longer re-bills the provider. A bounded LRU keeps the last few clips as
* BLOBS in hook memory (never the object URL — its lifecycle is fragile; a fresh
* URL is minted per playback and revoked by the normal replace/close paths, so
* eviction never has a URL to leak). Deliberately memory-only: NO IndexedDB, NO
* localStorage, NO Cache API — audio must not outlive the page (the audit
* contract: conversations persist, audio/blobs never do). A reload therefore
* clears the cache naturally, and re-listening after reload is a new paid
* synthesis BY DESIGN. Errors and empty results are never cached.
*/
/** Blob -> object URL; { url } -> url. */
function toUrl(src) {
	return src instanceof Blob ? URL.createObjectURL(src) : src.url;
}
function revokeIfBlob(url) {
	if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
}
/** Max clips the per-hook session cache retains (LRU evicts beyond this). */
const TTS_CACHE_MAX_CLIPS = 8;
/** Cache key: voice + exact text. The cache lives per hook instance, and a hook
* is bound to ONE adapter (= one provider/deployment/format), so the adapter's
* routing never needs to be part of the key. */
const clipKey = (text, voice) => `${voice}\u0000${text}`;
function useVoice(adapter, opts = {}) {
	const { onError } = opts;
	const [isOpen, setIsOpen] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [audioUrl, setAudioUrl] = useState(null);
	const [voiceName, setVoiceName] = useState("nova");
	const [isUserMessage, setIsUserMessage] = useState(false);
	const [currentVoice, setCurrentVoice] = useState("nova");
	const [currentText, setCurrentText] = useState("");
	const inFlight = useRef(false);
	const clipCache = useRef(/* @__PURE__ */ new Map());
	const audioUrlRef = useLatestRef(audioUrl);
	useEffect(() => () => revokeIfBlob(audioUrlRef.current), [audioUrlRef]);
	const synthesizeCached = useCallback(async (text, voice) => {
		const cache = clipCache.current;
		const key = clipKey(text, voice);
		const hit = cache.get(key);
		if (hit) {
			cache.delete(key);
			cache.set(key, hit);
			return hit;
		}
		const src = await adapter.synthesize(text, voice);
		if (src instanceof Blob && src.size > 0) {
			cache.set(key, src);
			while (cache.size > TTS_CACHE_MAX_CLIPS) {
				const oldest = cache.keys().next().value;
				if (oldest === void 0) break;
				cache.delete(oldest);
			}
		}
		return src;
	}, [adapter]);
	const getVoiceDisplayName = useCallback((voiceId) => {
		const found = adapter?.availableVoices?.find((v) => v.id === voiceId);
		const [firstWord] = found ? found.label.split(" ") : [];
		if (firstWord !== void 0) return firstWord;
		return voiceId.match(/([A-Z][a-z]+)Neural$/)?.[1] ?? voiceId;
	}, [adapter]);
	return {
		isOpen,
		isLoading,
		audioUrl,
		voiceName,
		isUserMessage,
		currentVoice,
		currentText,
		generateAudio: useCallback(async (text, voice = "nova", isUser = false) => {
			if (!adapter?.synthesize) return;
			if (inFlight.current) return;
			inFlight.current = true;
			setCurrentText(text);
			setCurrentVoice(voice);
			setIsUserMessage(isUser);
			setVoiceName(getVoiceDisplayName(voice));
			setIsOpen(true);
			setAudioUrl((prev) => {
				revokeIfBlob(prev);
				return null;
			});
			if (!clipCache.current.has(clipKey(text, voice))) setIsLoading(true);
			try {
				const src = await synthesizeCached(text, voice);
				setAudioUrl(toUrl(src));
			} catch (error) {
				onError?.(error, "useVoice:TTS");
				setIsOpen(false);
			} finally {
				inFlight.current = false;
				setIsLoading(false);
			}
		}, [
			adapter,
			getVoiceDisplayName,
			onError,
			synthesizeCached
		]),
		changeVoice: useCallback(async (newVoice) => {
			if (!currentText || !adapter?.synthesize) return;
			if (inFlight.current) return;
			inFlight.current = true;
			setCurrentVoice(newVoice);
			setVoiceName(getVoiceDisplayName(newVoice));
			setIsLoading(true);
			revokeIfBlob(audioUrl);
			setAudioUrl(null);
			try {
				const src = await synthesizeCached(currentText, newVoice);
				setAudioUrl(toUrl(src));
			} catch (error) {
				onError?.(error, "useVoice:VoiceChange");
			} finally {
				inFlight.current = false;
				setIsLoading(false);
			}
		}, [
			adapter,
			audioUrl,
			currentText,
			getVoiceDisplayName,
			onError,
			synthesizeCached
		]),
		close: useCallback(() => {
			setIsOpen(false);
			revokeIfBlob(audioUrlRef.current);
			setAudioUrl(null);
			setIsLoading(false);
			setCurrentText("");
			setIsUserMessage(false);
		}, [audioUrlRef]),
		hasCachedAudio: useCallback((text, voice = "nova") => clipCache.current.has(clipKey(text, voice)), [])
	};
}
export { useVoice };

//# sourceMappingURL=useVoice.js.map