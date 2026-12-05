import { AudioArtifact } from "./audioArtifact.js";
export interface AudioQueueItemProps {
  artifact: AudioArtifact;
  onTranscribe?: (id: string) => void;
  onRetry?: (id: string) => void;
  onDelete?: (id: string) => void;
  /** Mark a transcribed artifact as used/sent — hides it from the queue
   * without deleting the audio. */
  onArchive?: (id: string) => void;
  onGetPlaybackUrl?: (id: string) => Promise<string | null>;
  className?: string;
}
export declare function AudioQueueItem({ artifact, onTranscribe, onRetry, onDelete, onArchive, onGetPlaybackUrl, className }: AudioQueueItemProps): import("react").JSX.Element;