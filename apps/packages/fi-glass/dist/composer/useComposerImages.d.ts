import { MessageImage } from "@free-intelligence/core";
/** Media types the pipeline accepts end-to-end (mirrors the server allowlist). */
export declare const COMPOSER_IMAGE_MEDIA_TYPES: readonly ["image/jpeg", "image/png", "image/webp", "image/gif"];
/** Picker filter string for the file input. */
export declare const COMPOSER_IMAGE_ACCEPT: string;
/** Default maximum images per message (mirrors the server cap). */
export declare const DEFAULT_MAX_IMAGES = 4;
/** One attached image, preview-ready (`dataUrl`) and wire-ready (`data`). */
export interface ComposerImageDraft extends MessageImage {
  /** Stable id for chip rendering/removal. */
  id: string;
  /** `data:<mediaType>;base64,<data>` — feed straight into an <img src>. */
  dataUrl: string;
  /** Original file name (chip title/alt). */
  name: string;
}
export interface UseComposerImagesOptions {
  /** Max images attachable to one message. Default {@link DEFAULT_MAX_IMAGES}. */
  maxImages?: number;
  /** Surfaced with a human-readable message when a file is rejected. */
  onError?: (message: string) => void;
}
export interface ComposerImages {
  /** The images currently attached to the message being composed. */
  drafts: ComposerImageDraft[];
  /** Validate + encode picked/dropped/pasted files into drafts. */
  addFiles: (files: Iterable<File>) => Promise<void>;
  /**
   * A picked image is still being read/downscaled. A shell holds the send until
   * it is false, so the picture goes with THIS message and not the next one.
   */
  encoding: boolean;
  /** Detach one image. */
  remove: (id: string) => void;
  /** Detach all (called by the surface after a send). */
  clear: () => void;
  /**
   * Re-attach images handed back by a FAILED turn (`conversation.unsentImages`).
   * A send clears the drafts optimistically, so without this the pictures of a
   * turn the watchdog killed exist nowhere — the user gets their text back and
   * silently re-sends without them. Already-encoded, so no validation/downscale
   * round-trip; still bounded by `maxImages`.
   */
  restore: (images: MessageImage[]) => void;
  /** The drafts as wire-ready MessageImages. */
  toMessageImages: () => MessageImage[];
  /** Extract + add image files from a paste event. True if any were taken. */
  handlePaste: (event: {
    clipboardData: DataTransfer | null;
  }) => boolean;
}
export declare function useComposerImages(options?: UseComposerImagesOptions): ComposerImages;