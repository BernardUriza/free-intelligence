import { AudioQueueStore } from "./AudioQueueStore.js";
import { AudioArtifact, AudioQueuePolicy } from "./audioArtifact.js";
export interface UseDurableRecordingOptions {
  store: AudioQueueStore;
  policy?: AudioQueuePolicy;
  deviceId?: string | null;
  onSaved?: (artifact: AudioArtifact) => void;
  onError?: (message: string) => void;
}
export interface UseDurableRecordingReturn {
  artifact: AudioArtifact | null;
  recordingTime: number;
  /** Everything recorded so far, available while state === 'paused' (null
   * otherwise). A complete playable WAV — feed it to a player as a preview. */
  pausedPreviewBlob: Blob | null;
  bands: number[];
  audioLevel: number;
  isSilent: boolean;
  isStarting: boolean;
  startRecording: () => Promise<void>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => Promise<AudioArtifact | null>;
  cancelRecording: () => void;
  isAtCapacity: boolean;
}
export declare function useDurableRecording(opts: UseDurableRecordingOptions): UseDurableRecordingReturn;