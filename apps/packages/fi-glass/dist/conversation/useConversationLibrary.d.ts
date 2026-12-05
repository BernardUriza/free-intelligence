import { ChatMessage, ConversationLibrary, ConversationRecord, ConversationSummary } from "@free-intelligence/core";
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
export declare function useConversationLibrary(library: ConversationLibrary, options?: UseConversationLibraryOptions): ConversationLibraryState;