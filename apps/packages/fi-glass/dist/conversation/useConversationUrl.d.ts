import { ConversationSummary } from "@free-intelligence/core";
export declare const DEFAULT_CONVERSATION_PATH_PREFIX = "/c/";
/** The conversation id a path names (`/c/<id>` or `/c/<id>/`), or `null` for any other path. */
export declare function readConversationIdFromPath(pathname: string, prefix?: string): string | null;
/** The id the current address names — call it once, before the library mounts. */
export declare function readConversationIdFromLocation(prefix?: string): string | null;
export interface UseConversationUrlOptions {
  activeId: string | null;
  /** The library's summaries: an id becomes addressable once it is saved. */
  conversations: ConversationSummary[];
  /** Back/forward landed on another address: open that conversation, or a fresh one for `null`. */
  onNavigate: (conversationId: string | null) => void;
  /** Path prefix for a conversation. Default `/c/`. */
  prefix?: string;
  /** The address of "no conversation yet". Default `/`. */
  rootPath?: string;
}
export declare function useConversationUrl({ activeId, conversations, onNavigate, prefix, rootPath }: UseConversationUrlOptions): void;