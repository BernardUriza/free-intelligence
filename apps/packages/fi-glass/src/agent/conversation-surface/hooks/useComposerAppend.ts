'use client';

/**
 * fi-glass · conversation-surface/useComposerAppend — pull-once external text
 * injection (B3-VOICE-OG118-6, e.g. a durable-queue transcription). When
 * `composerAppend` becomes non-empty, append to the current input and signal
 * the consumer to reset it.
 */

import { useEffect, type Dispatch, type SetStateAction } from 'react';
import { useLatestRef } from '../../../shell/useLatestRef';

export function useComposerAppend(options: {
  composerAppend: string | undefined;
  onComposerAppendConsumed: (() => void) | undefined;
  setInput: Dispatch<SetStateAction<string>>;
}): void {
  const { composerAppend, onComposerAppendConsumed, setInput } = options;
  const onConsumedRef = useLatestRef(onComposerAppendConsumed);
  const setInputRef = useLatestRef(setInput);
  useEffect(() => {
    if (!composerAppend) return;
    setInputRef.current((prev) => (prev ? `${prev} ${composerAppend}` : composerAppend));
    onConsumedRef.current?.();
  }, [composerAppend, onConsumedRef, setInputRef]);
}
