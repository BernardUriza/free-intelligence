import { VoiceAdapter } from "@free-intelligence/core";
export interface UseDictationOptions {
  /** Chunk interval in ms handed to the recorder (default 30s). */
  timeSliceMs?: number;
  /** Specific audio input device id. */
  deviceId?: string | null;
  /** Called with the full accumulated transcript on each chunk. */
  onTranscriptUpdate?: (full: string) => void;
  /** Called on recording/transcription failure. */
  onError?: (message: string) => void;
}
export interface UseDictationReturn {
  isRecording: boolean;
  recordingTime: number;
  audioLevel: number;
  isSilent: boolean;
  /** Live, normalized (0..1) frequency bands — feed AudioVisualizer `levels`. */
  bands: number[];
  liveTranscript: string;
  isTranscribing: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<void>;
}
export declare function useDictation(adapter: VoiceAdapter | undefined, opts?: UseDictationOptions): UseDictationReturn;