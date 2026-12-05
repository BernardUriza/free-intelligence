/**
 * migrateConversationLibrary — local→cloud transcript migration.
 *
 * When a shell flips from a local library (IndexedDB) to a remote one (the
 * account signed in and the cloud store is now authoritative), the transcripts
 * that already live in the browser must not be stranded. A record the target
 * lacks is copied. A record BOTH have is merged when the source was written
 * after the target: the shell writes locally while the cloud store is still
 * connecting, so skipping the collision lost exactly those turns. The merge is
 * a union of messages (target metadata wins); nothing is ever removed, and the
 * source is left intact. Idempotent: a second run finds nothing to write.
 */
import { ConversationLibrary, ConversationRecord } from "@free-intelligence/core";
export interface MigrateConversationsResult {
  /** How many records were copied into the target. */
  migrated: number;
  /** How many existing target records gained messages only the source had. */
  merged: number;
  /** How many source records needed no write (the target already had everything). */
  skipped: number;
}
/**
 * Union of two copies of the same conversation: every message of `target`,
 * plus the ones only `source` has, ordered by timestamp (stable for ties).
 * `target` keeps its title, flags and project.
 *
 * @returns `target` itself (same reference) when `source` adds nothing.
 */
export declare function mergeConversationRecords(target: ConversationRecord, source: ConversationRecord): ConversationRecord;
export declare function migrateConversationLibrary(source: ConversationLibrary, target: ConversationLibrary): Promise<MigrateConversationsResult>;