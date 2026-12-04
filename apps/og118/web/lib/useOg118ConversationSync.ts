'use client';

/**
 * useOg118ConversationSync — pull server-side appends into the open thread.
 *
 * A background worker can append an assistant message to the cloud record
 * while the tab is open; nothing pushes that to the browser. This hook asks
 * the library to re-read the active record (a no-op when `updatedAt` did not
 * move) when the tab comes back (visibility/focus) and every `intervalMs`
 * while it is visible. Only meaningful in cloud mode — IndexedDB has no other
 * writer — never while a turn is streaming, so the fold is never raced, and
 * never for a thread with no message, which has no record to read yet.
 */

import { useEffect, useRef } from 'react';

const OG118_CONVERSATION_SYNC_MS = 15_000;

export interface Og118ConversationSyncOptions {
  /** Cloud mode only: a single-writer local store has nothing to pull. */
  enabled: boolean;
  /** A streaming turn owns the thread; polling waits for it to settle. */
  streaming: boolean;
  /** A thread with no message yet has no record server-side: asking for it only earns a 404. */
  empty: boolean;
  reloadActive: () => Promise<void>;
  intervalMs?: number;
}

export function useOg118ConversationSync({
  enabled,
  streaming,
  empty,
  reloadActive,
  intervalMs = OG118_CONVERSATION_SYNC_MS,
}: Og118ConversationSyncOptions): void {
  // Read through refs so a new reloadActive identity (it closes over the active
  // record) or a streaming flip never re-arms the interval.
  const reloadRef = useRef(reloadActive);
  reloadRef.current = reloadActive;
  const streamingRef = useRef(streaming);
  streamingRef.current = streaming;
  const emptyRef = useRef(empty);
  emptyRef.current = empty;

  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;
    let inFlight = false;
    const pull = () => {
      if (document.hidden || streamingRef.current || emptyRef.current || inFlight) return;
      inFlight = true;
      reloadRef.current()
        .catch((e) => console.error('[og118] conversation sync failed', e))
        .finally(() => {
          inFlight = false;
        });
    };
    const onVisible = () => {
      if (!document.hidden) pull();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', pull);
    const timer = setInterval(pull, intervalMs);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', pull);
      clearInterval(timer);
    };
  }, [enabled, intervalMs]);
}
