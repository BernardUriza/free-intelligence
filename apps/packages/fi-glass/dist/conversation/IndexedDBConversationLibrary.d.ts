/**
 * IndexedDBConversationLibrary — a browser ConversationLibrary (DD-002B1.2).
 *
 * Implements the @free-intelligence/core ConversationLibrary contract over
 * IndexedDB, zero external dependencies (a small promisified wrapper). This is
 * the first concrete adapter for the local-first transcript persistence the
 * core contract describes; later layers may add a backend adapter against the
 * SAME contract.
 *
 * Privacy: this adapter is a dumb store — it persists exactly the records it is
 * given. Sanitization (role/content/timestamp only, no tokens / metadata /
 * glass-box) happens upstream in core helpers, which the conversation hook uses
 * to build every record before `put`.
 *
 * SSR safety: the constructor never touches `indexedDB` (only stores config), so
 * instantiating during a server render is harmless. Any method that needs the DB
 * rejects with a CLEAR error when IndexedDB is unavailable (server render /
 * storage disabled) — it never fails silently.
 */
import { ConversationLibrary, ConversationRecord, ConversationSummary } from "@free-intelligence/core";
export interface IndexedDBConversationLibraryOptions {
  /** Database name. Default: `free-intelligence-conversations`. */
  dbName?: string;
  /** Object store name. Default: `conversations`. */
  storeName?: string;
}
export declare class IndexedDBConversationLibrary implements ConversationLibrary {
  private readonly dbName;
  private readonly storeName;
  private dbPromise;
  constructor(options?: IndexedDBConversationLibraryOptions);
  /** Open (and lazily create) the database. Rejects clearly if unavailable. */
  private open;
  /** Run one request inside a transaction and resolve with its result. */
  private run;
  /** All conversations as light summaries, newest `updatedAt` first. */
  list(): Promise<ConversationSummary[]>;
  /** The full record for `id`, or `null` if none. */
  get(id: string): Promise<ConversationRecord | null>;
  /** Insert or replace a record by its `id`. */
  put(record: ConversationRecord): Promise<void>;
  /** Remove the record for `id` (no-op if absent). */
  delete(id: string): Promise<void>;
  /** Remove every stored conversation. */
  clear(): Promise<void>;
}