import { ReactNode } from "react";
import { ConversationSummary } from "@free-intelligence/core";
export interface ConversationArchiveDialogLabels {
  title: string;
  selectAll: string;
  selectNone: string;
  cancel: string;
  /** The confirm button for `n` selected chats. */
  archive: (n: number) => string;
  /** Shown after a partial failure: `failed` chats out of `total` could not be archived. */
  failed: (failed: number, total: number) => string;
  empty: string;
}
export interface ConversationArchiveDialogProps {
  open: boolean;
  /** The candidates: pass the chats that are NOT archived yet. */
  conversations: ConversationSummary[];
  /** Archive these ids; resolve with the ids that failed (see `archiveConversations`). */
  onArchive: (ids: string[]) => Promise<string[]>;
  onClose: () => void;
  /** Secondary line per row (e.g. a formatted date). Omit for title only. */
  renderMeta?: (conversation: ConversationSummary) => ReactNode;
  labels?: Partial<ConversationArchiveDialogLabels>;
}
export declare const FI_ARCHIVE_DIALOG_CLASS = "fi-archive-dialog";
/** Inject the idempotent archive-dialog stylesheet (no-op on the server / if already present). */
export declare function ensureArchiveDialogStyle(): void;
export declare function ConversationArchiveDialog({ open, conversations: given, onArchive, onClose, renderMeta, labels: labelOverrides }: ConversationArchiveDialogProps): import("react").JSX.Element;