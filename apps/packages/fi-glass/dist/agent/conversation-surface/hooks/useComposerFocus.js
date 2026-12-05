"use client";
import { useCallback, useEffect, useRef } from "react";
// src/agent/conversation-surface/hooks/useComposerFocus.ts
/**
* fi-glass · conversation-surface/useComposerFocus — composer focus recovery
* (B3-FIGLASS-10). The daily-driver audit's "Enter no envía": clicking the
* mic/send button leaves focus ON the button, so the next Enter re-triggers the
* button instead of sending. The surface owns the composer, so it owns getting
* focus BACK to it after voice/send/stream — via the typed textarea ref (never
* by reaching into the composer's internal DOM).
*
* Refocuses when a turn settles (clean finish, stream error, or the timeout
* watchdog) and when dictation finishes transcribing — in both cases the user's
* next natural act is typing/Enter, but their click left focus elsewhere.
*/
function useComposerFocus(options) {
	const { isStreaming, isTranscribing } = options;
	const inputRef = useRef(null);
	const refocusComposer = useCallback(() => {
		const el = inputRef.current;
		if (!el || el.disabled) return;
		const active = document.activeElement;
		if (active instanceof HTMLElement && active !== el && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable)) return;
		el.focus();
	}, []);
	const wasStreaming = useRef(false);
	useEffect(() => {
		if (wasStreaming.current && !isStreaming) refocusComposer();
		wasStreaming.current = isStreaming;
	}, [isStreaming, refocusComposer]);
	const wasTranscribing = useRef(false);
	useEffect(() => {
		if (wasTranscribing.current && !isTranscribing) refocusComposer();
		wasTranscribing.current = isTranscribing;
	}, [isTranscribing, refocusComposer]);
	return inputRef;
}
export { useComposerFocus };

//# sourceMappingURL=useComposerFocus.js.map