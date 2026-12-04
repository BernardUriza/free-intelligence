'use client';

/**
 * useConversationLibrary — the reusable multi-conversation manager (DD-002B1.2).
 *
 * Wraps any ConversationLibrary (e.g. IndexedDBConversationLibrary) into the
 * state a sidebar needs: the list of summaries, the active conversation's id +
 * messages, and the lifecycle (new / switch / delete / persist). It owns the
 * conversation identity; the active id is what a consumer (og118) will reuse as
 * the backend session_id so the local transcript and the server thread share one
 * identity.
 *
 * It does NOT render anything and takes no transport/agent dependency — the app
 * composes it with `useAgentConversation` (live thread) and builds the sidebar
 * UI itself. Keeping the manager here (not in the consumer) is the framework-first
 * answer to DD-002: every future shell inherits conversation persistence.
 *
 * Privacy: every persisted record is built through core helpers
 * (`sanitizeConversationMessage` + title/preview derivation), so only
 * role/content/timestamp reach storage — never tokens, metadata, tool payloads
 * or glass-box state.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type ChatMessage,
  type ConversationLibrary,
  type ConversationMetadataPatch,
  type ConversationRecord,
  type ConversationSummary,
  applyConversationMetadataPatch,
  conversationArchivePatch,
  conversationPinPatch,
  conversationRenamePatch,
  CONVERSATION_SCHEMA_VERSION,
  deriveConversationPreview,
  resolveConversationTitle,
  sanitizeConversationMessage,
} from '@free-intelligence/core';
import { mergeConversationRecords } from './migrateConversationLibrary';
import { useLatestRef } from '../shell/useLatestRef';

// Enough to finish a sidebar of ~50 chats in a few round trips without opening
// fifty requests against a cold-starting API at once.
const ARCHIVE_BATCH_CONCURRENCY = 4;

export interface UseConversationLibraryOptions {
  /** Mint a new conversation id. Default: `crypto.randomUUID`. Injectable for tests. */
  idFactory?: () => string;
  /** ISO timestamp provider for createdAt/updatedAt. Default: wall clock. Injectable for tests. */
  now?: () => string;
  /**
   * The resource a NEW conversation is born into (og118 passes its active
   * project). Stamped on first persist and preserved after that.
   *
   * Deliberately birth-only: an existing conversation keeps the resource it was
   * started in, so changing the selection does not re-file the whole history
   * under whatever happens to be active right now.
   */
  projectId?: string;
  /**
   * The conversation the URL names, for a routed shell (`/c/<id>`). A string opens
   * that conversation; `null` starts a fresh one. When set, the library never
   * falls back to "the most recent" on its own — the address decides what is open.
   */
  initialActiveId?: string | null;
}

/** `load` = the store could not be read (mount, store swap, or its retry). */
export type ConversationAction = 'load' | 'switch' | 'delete' | 'rename' | 'pin' | 'archive';

export interface ConversationActionError {
  action: ConversationAction;
  conversationId: string;
  message: string;
  cause: unknown;
}

export interface ConversationLibraryState {
  /** False until the first hydration from storage finishes. */
  ready: boolean;
  /** All conversations as light summaries, newest first (for the sidebar). */
  conversations: ConversationSummary[];
  /** The active conversation id (doubles as the backend session_id). */
  activeId: string | null;
  /** The active conversation's messages (seed for the live thread). */
  activeMessages: ChatMessage[];
  /** The active conversation's full record, or null if not yet persisted. */
  activeRecord: ConversationRecord | null;
  /** Start a fresh conversation: new id, empty thread, NOT persisted until first message. */
  newConversation: () => void;
  /** Load and activate an existing conversation by id. Throws clearly if it is gone. */
  switchConversation: (id: string) => Promise<void>;
  /** Delete a conversation; if it was active, activate the next most recent (or a fresh one). */
  deleteConversation: (id: string) => Promise<void>;
  /** Rename a conversation; an empty/whitespace title reverts to the auto-derived
   * one. A custom title survives future message persists. Throws if `id` is gone. */
  renameConversation: (id: string, title: string) => Promise<void>;
  /** Pin (`true`) or unpin (`false`) a conversation. Pinning lifts it out of the
   * archive; the pinned section orders by last-pinned first. Throws if `id` is gone. */
  pinConversation: (id: string, pinned: boolean) => Promise<void>;
  /** Archive (`true`) or unarchive (`false`) a conversation — the reversible
   * alternative to delete. Archiving clears any pin. Throws if `id` is gone. */
  archiveConversation: (id: string, archived: boolean) => Promise<void>;
  /**
   * Archive many conversations at once (the "clean up my sidebar" gesture). Never
   * throws: resolves with the ids that could NOT be archived, so the caller keeps
   * them selected and says so. One list refresh for the whole batch.
   */
  archiveConversations: (ids: string[]) => Promise<string[]>;
  /**
   * Persist a conversation's messages (no-op for an empty thread). `conversationId`
   * is the conversation the thread BELONGS to (default: the active one); a write
   * that lands after the user moved elsewhere saves that conversation and leaves
   * the active one alone.
   */
  persist: (messages: ChatMessage[], conversationId?: string | null) => Promise<void>;
  /**
   * Mark a conversation (default: the active one) as holding the user's work —
   * a turn was sent in it. A store swap then keeps it active even before its
   * first save, instead of moving the user to the new store's most recent.
   */
  claimActive: (conversationId?: string | null) => void;
  /** Re-read the summary list from storage. */
  refresh: () => Promise<void>;
  /**
   * Re-read the ACTIVE record from storage and adopt it if another writer (a
   * background worker, the same account on another device) bumped `updatedAt`.
   * A no-op when nothing changed, so polling it costs no re-render. Throws
   * like `switchConversation` when a previously stored record is gone.
   */
  reloadActive: () => Promise<void>;
  /** The last sidebar action that failed, kept until it succeeds, is retried or dismissed. */
  actionError: ConversationActionError | null;
  /** Re-run exactly the failed action. */
  retryAction: () => void;
  dismissActionError: () => void;
}

const randomId = () => crypto.randomUUID();
const isoNow = () => new Date().toISOString();

export function useConversationLibrary(
  library: ConversationLibrary,
  options: UseConversationLibraryOptions = {},
): ConversationLibraryState {
  const idFactory = options.idFactory ?? randomId;
  const nowFn = options.now ?? isoNow;
  const { projectId } = options;
  const routed = options.initialActiveId !== undefined;

  const [ready, setReady] = useState(false);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(() =>
    routed ? options.initialActiveId ?? idFactory() : null,
  );
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [activeRecord, setActiveRecord] = useState<ConversationRecord | null>(null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const activeRecordRef = useRef(activeRecord);
  activeRecordRef.current = activeRecord;
  const claimedId = useRef<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [actionError, setActionError] = useState<ConversationActionError | null>(null);
  const failedRun = useRef<(() => Promise<void>) | null>(null);

  const guard = useCallback(async function guarded(
    action: ConversationAction,
    conversationId: string,
    run: () => Promise<void>,
  ): Promise<void> {
    try {
      await run();
      setActionError((prev) =>
        prev?.action === action && prev.conversationId === conversationId ? null : prev,
      );
    } catch (cause) {
      failedRun.current = () => guarded(action, conversationId, run);
      setActionError({
        action,
        conversationId,
        message: cause instanceof Error && cause.message ? cause.message : String(cause),
        cause,
      });
      throw cause;
    }
  }, []);

  const retryAction = useCallback(() => {
    const again = failedRun.current;
    if (!again) return;
    failedRun.current = null;
    setActionError(null);
    void again().catch(() => {});
  }, []);

  const dismissActionError = useCallback(() => {
    failedRun.current = null;
    setActionError(null);
  }, []);

  const refresh = useCallback(async () => {
    setConversations(await library.list());
  }, [library]);

  const hydrateInputs = useLatestRef({ idFactory, routed });
  // Runs on mount, on every store swap and on a load retry. The conversation the
  // user is in survives a swap; only an untouched one adopts the store's most recent.
  useEffect(() => {
    let cancelled = false;
    const { idFactory, routed } = hydrateInputs.current;
    const isCurrent = (id: string | null) => !cancelled && activeIdRef.current === id;
    const adopt = (id: string, record: ConversationRecord | null) => {
      setActiveId(id);
      setActiveMessages(record?.messages ?? []);
      setActiveRecord(record);
    };
    void (async () => {
      const current = activeIdRef.current;
      try {
        const list = await library.list();
        if (cancelled) return;
        setConversations(list);
        const previous = activeRecordRef.current;
        if (current && list.some((summary) => summary.id === current)) {
          const stored = await library.get(current);
          if (!isCurrent(current) || !stored) return;
          const carried =
            previous?.id === current ? mergeConversationRecords(stored, previous) : stored;
          if (carried !== stored) await library.put(carried);
          if (isCurrent(current)) adopt(current, carried);
          return;
        }
        if (current && claimedId.current === current) {
          if (previous?.id === current) await library.put(previous);
          return;
        }
        if (routed) {
          if (isCurrent(current) && current === null) adopt(idFactory(), null);
          return;
        }
        // An archived chat is put away on purpose: it is never what opens by default.
        const recent = list.find((summary) => !summary.archivedAt);
        if (recent) {
          const record = await library.get(recent.id);
          if (isCurrent(current)) adopt(recent.id, record ?? null);
        } else if (isCurrent(current) && (current === null || previous !== null)) {
          adopt(idFactory(), null);
        }
      } catch (cause) {
        if (cancelled) return;
        failedRun.current = async () => setLoadAttempt((n) => n + 1);
        setActionError({
          action: 'load',
          conversationId: current ?? '',
          message: cause instanceof Error && cause.message ? cause.message : String(cause),
          cause,
        });
        if (activeIdRef.current === null) adopt(idFactory(), null);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [library, loadAttempt, hydrateInputs]);

  const claimActive = useCallback((conversationId?: string | null) => {
    claimedId.current = conversationId ?? activeIdRef.current;
  }, []);

  const newConversation = useCallback(() => {
    setActiveId(idFactory());
    setActiveMessages([]);
    setActiveRecord(null);
  }, [idFactory]);

  const switchConversation = useCallback(
    async (id: string) => {
      const record = await library.get(id);
      if (!record) {
        // Stale summary (record deleted elsewhere): refresh and surface clearly.
        await refresh();
        throw new Error(
          `useConversationLibrary: conversation "${id}" not found`,
        );
      }
      setActiveId(id);
      setActiveMessages(record.messages);
      setActiveRecord(record);
    },
    [library, refresh],
  );

  const reloadActive = useCallback(async () => {
    const id = activeId;
    if (!id) return;
    const record = await library.get(id);
    // The user may have switched while the read was in flight: never adopt a
    // record for a conversation that is no longer the active one.
    if (activeIdRef.current !== id) return;
    if (!record) {
      // A never-persisted conversation has no record yet — nothing to reload.
      if (!activeRecord) return;
      await refresh();
      throw new Error(
        `useConversationLibrary: conversation "${id}" not found`,
      );
    }
    if (record.updatedAt === activeRecord?.updatedAt) return;
    setActiveRecord(record);
    setActiveMessages(record.messages);
    await refresh();
  }, [library, activeId, activeRecord, refresh]);

  const persist = useCallback(
    async (messages: ChatMessage[], conversationId?: string | null) => {
      // Never persist an empty thread — a brand-new conversation stays in-memory
      // until its first real message.
      if (messages.length === 0) return;
      const id = conversationId ?? activeIdRef.current ?? idFactory();
      const now = nowFn();
      const held = activeRecordRef.current;
      // Preserve createdAt when updating the same record; otherwise it's new.
      const prevForTitle =
        held?.id === id
          ? held
          : id === activeIdRef.current
            ? undefined
            : ((await library.get(id)) ?? undefined);
      const createdAt = prevForTitle ? prevForTitle.createdAt : now;
      const clean = messages.map(sanitizeConversationMessage);
      // Birth-only, and the discriminator is the RECORD's existence, not whether
      // it happens to carry a value. `prev?.projectId ?? projectId` reads the
      // same and is wrong: a conversation started with nothing selected would
      // adopt whatever project got selected later, silently re-filing a thread
      // the user never moved.
      const bornIn = prevForTitle ? prevForTitle.projectId : projectId;
      const record: ConversationRecord = {
        id,
        title: resolveConversationTitle(clean, prevForTitle),
        titleCustom: prevForTitle?.titleCustom,
        createdAt,
        updatedAt: now,
        messages: clean,
        preview: deriveConversationPreview(clean),
        // Organization flags ride along for the SINGLE-WRITER (IndexedDB) store,
        // where nothing else preserves them. A shared store ignores what a put
        // says about them and keeps its own — a device with a stale copy is not
        // allowed to have an opinion here, which is what closes the race.
        ...(prevForTitle?.pinnedAt ? { pinnedAt: prevForTitle.pinnedAt } : {}),
        ...(prevForTitle?.archivedAt ? { archivedAt: prevForTitle.archivedAt } : {}),
        ...(bornIn ? { projectId: bornIn } : {}),
        schemaVersion: CONVERSATION_SCHEMA_VERSION,
      };
      await library.put(record);
      // The user may have moved on while the write was in flight: saving a
      // conversation never re-activates it.
      if (activeIdRef.current === id || activeIdRef.current === null) {
        setActiveId(id);
        setActiveMessages(record.messages);
        setActiveRecord(record);
      }
      await refresh();
    },
    [idFactory, nowFn, library, refresh, projectId],
  );

  const deleteConversation = useCallback(
    async (id: string) => {
      await library.delete(id);
      const list = await library.list();
      setConversations(list);
      if (id !== activeId) return;
      // Deleted the active one: fall back to the next most recent, or a fresh id.
      const next = list[0];
      if (next) {
        const record = await library.get(next.id);
        setActiveId(next.id);
        setActiveMessages(record?.messages ?? []);
        setActiveRecord(record ?? null);
      } else {
        setActiveId(idFactory());
        setActiveMessages([]);
        setActiveRecord(null);
      }
    },
    [library, activeId, idFactory],
  );

  // Shared metadata-mutation seam for rename/pin/archive.
  //
  // The delta — not the whole record — is what travels when the backing store
  // offers `patch`. A shared cloud store has a second writer (the same account
  // on a phone and a desktop), and a whole-record write from whichever side
  // holds the older copy silently drops the flags it never knew about: pin on
  // the phone, send a message from the desktop, pin gone, nothing reported.
  // A delta carries no opinion about what it does not name, so there is
  // nothing left to drop. A single-browser store has no second writer, so the
  // read-apply-write below stays correct there and needs no extra verb.
  const mutateMetadata = useCallback(
    async (
      id: string,
      patchOf: (record: ConversationRecord) => ConversationMetadataPatch,
    ) => {
      const record = await library.get(id);
      if (!record) {
        // Stale summary (deleted elsewhere): refresh and surface clearly.
        await refresh();
        throw new Error(
          `useConversationLibrary: conversation "${id}" not found`,
        );
      }
      const patch = patchOf(record);
      let next: ConversationRecord | null;
      if (library.patch) {
        next = await library.patch(id, patch);
        if (!next) {
          // Deleted between the read and the write, from the other device.
          await refresh();
          throw new Error(
            `useConversationLibrary: conversation "${id}" not found`,
          );
        }
      } else {
        next = applyConversationMetadataPatch(record, patch);
        await library.put(next);
      }
      if (id === activeId) {
        setActiveRecord(next);
        setActiveMessages(next.messages);
      }
      await refresh();
    },
    [library, activeId, refresh],
  );

  const renameConversation = useCallback(
    async (id: string, title: string) =>
      mutateMetadata(id, (record) => conversationRenamePatch(record, title, nowFn())),
    [mutateMetadata, nowFn],
  );

  const pinConversation = useCallback(
    async (id: string, pinned: boolean) =>
      mutateMetadata(id, () => conversationPinPatch(pinned, nowFn())),
    [mutateMetadata, nowFn],
  );

  const archiveConversation = useCallback(
    async (id: string, archived: boolean) =>
      mutateMetadata(id, () => conversationArchivePatch(archived, nowFn())),
    [mutateMetadata, nowFn],
  );

  const archiveConversations = useCallback(
    async (ids: string[]): Promise<string[]> => {
      const pending = [...new Set(ids)];
      const failed: string[] = [];
      const archiveOne = async (id: string) => {
        const patch = conversationArchivePatch(true, nowFn());
        try {
          if (library.patch) {
            if (!(await library.patch(id, patch))) failed.push(id);
            return;
          }
          const record = await library.get(id);
          if (!record) {
            failed.push(id);
            return;
          }
          await library.put(applyConversationMetadataPatch(record, patch));
        } catch {
          failed.push(id);
        }
      };
      for (let i = 0; i < pending.length; i += ARCHIVE_BATCH_CONCURRENCY) {
        await Promise.all(pending.slice(i, i + ARCHIVE_BATCH_CONCURRENCY).map(archiveOne));
      }
      const active = activeIdRef.current;
      if (active && pending.includes(active) && !failed.includes(active)) {
        const record = await library.get(active).catch(() => null);
        if (record && activeIdRef.current === active) {
          setActiveRecord(record);
          setActiveMessages(record.messages);
        }
      }
      await refresh().catch(() => undefined);
      return failed;
    },
    [library, nowFn, refresh],
  );

  const guardedSwitch = useCallback(
    (id: string) => guard('switch', id, () => switchConversation(id)),
    [guard, switchConversation],
  );
  const guardedDelete = useCallback(
    (id: string) => guard('delete', id, () => deleteConversation(id)),
    [guard, deleteConversation],
  );
  const guardedRename = useCallback(
    (id: string, title: string) => guard('rename', id, () => renameConversation(id, title)),
    [guard, renameConversation],
  );
  const guardedPin = useCallback(
    (id: string, pinned: boolean) => guard('pin', id, () => pinConversation(id, pinned)),
    [guard, pinConversation],
  );
  const guardedArchive = useCallback(
    (id: string, archived: boolean) => guard('archive', id, () => archiveConversation(id, archived)),
    [guard, archiveConversation],
  );

  return {
    ready,
    conversations,
    activeId,
    activeMessages,
    activeRecord,
    newConversation,
    switchConversation: guardedSwitch,
    deleteConversation: guardedDelete,
    renameConversation: guardedRename,
    pinConversation: guardedPin,
    archiveConversation: guardedArchive,
    archiveConversations,
    persist,
    claimActive,
    refresh,
    reloadActive,
    actionError,
    retryAction,
    dismissActionError,
  };
}
