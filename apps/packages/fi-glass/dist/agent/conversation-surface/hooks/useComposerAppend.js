"use client";
import { useEffect, useEffectEvent } from "react";
// src/agent/conversation-surface/hooks/useComposerAppend.ts
/**
* fi-glass · conversation-surface/useComposerAppend — pull-once external text
* injection (B3-VOICE-OG118-6, e.g. a durable-queue transcription). When
* `composerAppend` becomes non-empty, append to the current input and signal
* the consumer to reset it.
*/
function useComposerAppend(options) {
	const { composerAppend, onComposerAppendConsumed, setInput } = options;
	const consume = useEffectEvent((text) => {
		setInput((prev) => prev ? `${prev} ${text}` : text);
		onComposerAppendConsumed?.();
	});
	useEffect(() => {
		if (composerAppend) consume(composerAppend);
	}, [composerAppend]);
}
export { useComposerAppend };

//# sourceMappingURL=useComposerAppend.js.map