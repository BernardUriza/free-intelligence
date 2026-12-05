'use client';

/**
 * fi-glass · conversation-surface/useComposerAppend — pull-once external text
 * injection (B3-VOICE-OG118-6, e.g. a durable-queue transcription). When
 * `composerAppend` becomes non-empty, append to the current input and signal
 * the consumer to reset it.
 */

import { useEffect, useEffectEvent, type Dispatch, type SetStateAction } from 'react';

export function useComposerAppend(options: {
  composerAppend: string | undefined;
  onComposerAppendConsumed: (() => void) | undefined;
  setInput: Dispatch<SetStateAction<string>>;
}): void {
  const { composerAppend, onComposerAppendConsumed, setInput } = options;
  const consume = useEffectEvent((text: string) => {
    setInput((prev) => (prev ? `${prev} ${text}` : text));
    onComposerAppendConsumed?.();
  });
  useEffect(() => {
    if (composerAppend) consume(composerAppend);
  }, [composerAppend]);
}
