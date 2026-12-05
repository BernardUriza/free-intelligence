/**
 * fi-glass/conversation — local-first conversation persistence (DD-002B1.2).
 *
 * The browser adapter for core's ConversationLibrary contract plus the reusable
 * multi-conversation manager hook. Composes with `fi-glass/agent`'s
 * `useAgentConversation` (live thread) so any shell can offer a chat sidebar +
 * refresh-safe transcript without re-implementing persistence in the app.
 */
import { EphemeralConversationLibrary } from "./EphemeralConversationLibrary.js";
import { IndexedDBConversationLibrary, IndexedDBConversationLibraryOptions } from "./IndexedDBConversationLibrary.js";
import { RemoteConversationLibrary, RemoteConversationLibraryOptions } from "./RemoteConversationLibrary.js";
import { MigrateConversationsResult, mergeConversationRecords, migrateConversationLibrary } from "./migrateConversationLibrary.js";
import { ConversationAction, ConversationActionError, ConversationLibraryState, UseConversationLibraryOptions, useConversationLibrary } from "./useConversationLibrary.js";
import { useIndexedDBConversationLibrary } from "./useIndexedDBConversationLibrary.js";
import { ConversationArchiveDialog, ConversationArchiveDialogLabels, ConversationArchiveDialogProps, FI_ARCHIVE_DIALOG_CLASS, ensureArchiveDialogStyle } from "./ConversationArchiveDialog.js";
import { DEFAULT_CONVERSATION_PATH_PREFIX, UseConversationUrlOptions, readConversationIdFromLocation, readConversationIdFromPath, useConversationUrl } from "./useConversationUrl.js";
import { CloudConversationLibraryState, CloudSyncStatus, UseCloudConversationLibraryOptions, useCloudConversationLibrary } from "./useCloudConversationLibrary.js";
export { type CloudConversationLibraryState, type CloudSyncStatus, type ConversationAction, type ConversationActionError, ConversationArchiveDialog, type ConversationArchiveDialogLabels, type ConversationArchiveDialogProps, type ConversationLibraryState, DEFAULT_CONVERSATION_PATH_PREFIX, EphemeralConversationLibrary, FI_ARCHIVE_DIALOG_CLASS, IndexedDBConversationLibrary, type IndexedDBConversationLibraryOptions, type MigrateConversationsResult, RemoteConversationLibrary, type RemoteConversationLibraryOptions, type UseCloudConversationLibraryOptions, type UseConversationLibraryOptions, type UseConversationUrlOptions, ensureArchiveDialogStyle, mergeConversationRecords, migrateConversationLibrary, readConversationIdFromLocation, readConversationIdFromPath, useCloudConversationLibrary, useConversationLibrary, useConversationUrl, useIndexedDBConversationLibrary };