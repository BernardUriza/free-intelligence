/**
 * RemoteConversationLibrary — the cloud ConversationLibrary adapter.
 *
 * Implements the @free-intelligence/core contract over the server's
 * /conversations CRUD (og118 is the canary backend), so a signed-in account's
 * transcripts follow it across browsers/devices instead of living in one
 * browser's IndexedDB. Same dumb-store discipline as the IndexedDB adapter:
 * records arrive already sanitized (core helpers upstream) and are stored as
 * given; the server enforces ownership by the auth principal.
 *
 * Transport is injected, never assumed: `headers` supplies the Authorization
 * header per request (tokens rotate — read at call time, not construction),
 * and `fetchImpl` is overridable for tests/non-browser runtimes.
 */
import { ConversationLibrary, ConversationMetadataPatch, ConversationRecord, ConversationSummary } from "@free-intelligence/core";
export interface RemoteConversationLibraryOptions {
  /** API origin, e.g. `https://api.example.com` (no trailing slash needed). */
  baseUrl: string;
  /** Per-request headers (Authorization). Read at call time so rotated tokens
   * are picked up. Default: none. */
  headers?: () => Record<string, string>;
  /** Fetch implementation. Default: the global `fetch`. */
  fetchImpl?: typeof fetch;
}
export declare class RemoteConversationLibrary implements ConversationLibrary {
  private readonly baseUrl;
  private readonly headers;
  private readonly fetchImpl;
  constructor(options: RemoteConversationLibraryOptions);
  private request;
  private static fail;
  list(): Promise<ConversationSummary[]>;
  get(id: string): Promise<ConversationRecord | null>;
  put(record: ConversationRecord): Promise<void>;
  /**
   * Send a metadata delta instead of the whole record.
   *
   * Implemented HERE and not on the IndexedDB adapter because this is the
   * adapter with a second writer: the same account on a phone and a desktop
   * both write this store. A whole-record `put` from whichever device holds the
   * older copy drops the flags it never knew about — the delta carries no
   * opinion about anything it does not name, so there is nothing to drop.
   *
   * Returns the server's merged record (it owns the merge), or `null` if the
   * conversation is gone — deleted from the other device, the same shape `get`
   * already reports.
   */
  patch(id: string, patch: ConversationMetadataPatch): Promise<ConversationRecord | null>;
  delete(id: string): Promise<void>;
  clear(): Promise<void>;
}