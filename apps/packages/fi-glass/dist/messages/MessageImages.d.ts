/**
 * fi-glass · MessageImages — the images attached to a chat message, rendered
 * in its bubble (OG118-IMAGE-UPLOAD-1). Framework-owned so every shell's
 * transcript shows the picture the user sent (live-optimistic AND after a
 * reload — the base64 rides inside the persisted ChatMessage).
 */
import { MessageImage } from "@free-intelligence/core";
export interface MessageImagesProps {
  images: MessageImage[] | undefined;
  className?: string;
  imageClassName?: string;
  /** alt-text prefix per image. Default: "Imagen adjunta". */
  altLabel?: string;
}
export declare function MessageImages({ images, className, imageClassName, altLabel }: MessageImagesProps): import("react").JSX.Element | null;