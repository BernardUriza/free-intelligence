/**
 * fi-glass · composer image-attachment UI (OG118-IMAGE-UPLOAD-1):
 *
 *   - ComposerImageChips — thumbnail chips of the images attached to the
 *     message being composed (ComposerFrame HEADER slot: a preview OF the
 *     draft, exactly like the recorded-audio draft), each with a remove button.
 *   - useImagePicker — the hidden file input + an `open()` to trigger it. Not a
 *     button: attaching an image is ONE of the composer's capabilities, and they
 *     all live behind the shared "+" (ComposerActions). A dedicated icon button
 *     per capability is exactly the crowding the "+" exists to prevent.
 *
 * Presentation only — state lives in `useComposerImages`. Styling arrives via
 * className props; sensible inline defaults keep an unstyled consumer usable.
 */
import { ReactNode } from "react";
import { ComposerImageDraft } from "./useComposerImages.js";
export interface ComposerImageChipsProps {
  drafts: ComposerImageDraft[];
  onRemove: (id: string) => void;
  /** Disable removal (e.g. while a turn streams). */
  disabled?: boolean;
  className?: string;
  /** aria-label template for a chip's remove button. Default: "Quitar imagen". */
  removeLabel?: string;
}
export declare function ComposerImageChips({ drafts, onRemove, disabled, className, removeLabel }: ComposerImageChipsProps): import("react").JSX.Element | null;
export interface ImagePicker {
  /** Render this anywhere inside the composer — it is the hidden file input. */
  input: ReactNode;
  /** Open the OS file picker (wire it to a ComposerAction's onSelect). */
  open: () => void;
}
/**
 * The image file-picker as a CAPABILITY, not a button: it hands back the hidden
 * input to render and an `open()` for whatever affordance invokes it — today the
 * shared "+" menu (ComposerActions).
 */
export declare function useImagePicker(onFiles: (files: File[]) => void): ImagePicker;