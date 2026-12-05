import { VoiceAdapter } from "@free-intelligence/core";
import { AudioQueueStore } from "./AudioQueueStore.js";
import { AudioArtifact } from "./audioArtifact.js";
export interface UseAudioQueueOptions {
  store: AudioQueueStore;
  adapter?: VoiceAdapter;
  onTranscribed?: (id: string, text: string) => void;
  onError?: (id: string, message: string) => void;
}
export interface UseAudioQueueReturn {
  artifacts: AudioArtifact[];
  totalBytes: number;
  isLoading: boolean;
  transcribeArtifact: (id: string) => Promise<void>;
  retryTranscription: (id: string) => Promise<void>;
  getPlaybackUrl: (id: string) => Promise<string | null>;
  deleteArtifact: (id: string) => Promise<void>;
  archiveArtifact: (id: string) => Promise<void>;
  clearTranscribed: () => Promise<void>;
  reload: () => Promise<void>;
}
export declare function useAudioQueue(opts: UseAudioQueueOptions): UseAudioQueueReturn;