import { UploadStatus } from "./types.js";
export interface ChatFilePreviewProps {
  file: File;
  status: UploadStatus;
  progress?: number;
  error?: string;
  onCancel: () => void;
}
export declare function ChatFilePreview({ file, status, progress, error, onCancel }: ChatFilePreviewProps): import("react").JSX.Element;