import { ConversationLibrary } from "@free-intelligence/core";
export type CloudSyncStatus = 'local' | 'connecting' | 'cloud' | 'unreachable';
export interface UseCloudConversationLibraryOptions {
  local: ConversationLibrary;
  remote: ConversationLibrary;
  enabled: boolean;
  scopeKey: string | null;
  retryDelaysMs?: readonly number[];
  slowAfterMs?: number;
}
export interface CloudConversationLibraryState {
  library: ConversationLibrary;
  status: CloudSyncStatus;
  slow: boolean;
  retry: () => void;
}
/**
 * Hands a shell its conversation store while the cloud one is reached: local until the
 * local→cloud migration settles, then remote; an unreachable server retries with backoff.
 *
 * @returns `status` tells the UI the truth about where writes land right now; `slow` flips
 * when connecting outlasts `slowAfterMs` (a scale-to-zero cold start); `retry` reconnects now.
 */
export declare function useCloudConversationLibrary({ local, remote, enabled, scopeKey, retryDelaysMs, slowAfterMs }: UseCloudConversationLibraryOptions): CloudConversationLibraryState;