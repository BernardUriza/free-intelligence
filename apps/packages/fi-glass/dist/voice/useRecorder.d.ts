/**
 * useRecorder Hook
 *
 * Maneja la grabación de audio con arquitectura dual recorder:
 * - Chunked recorder: Para transcripción en tiempo real (chunks de 3s)
 * - Continuous recorder: Para audio completo sin chunks (playback final)
 *
 * Extraído de ConversationCapture durante refactoring incremental.
 *
 * @example
 * const { isRecording, recordingTime, startRecording, stopRecording, fullAudioBlob, currentStream } =
 *   useRecorder({
 *     onChunk: async (blob, chunkNumber) => {
 *       // Process chunk (upload, transcribe, etc.)
 *     },
 *     onError: (error) => console.error(error)
 *   });
 */
interface UseRecorderConfig {
  onChunk: (blob: Blob, chunkNumber: number) => Promise<void> | void;
  onError?: (error: string) => void;
  timeSlice?: number;
  sampleRate?: number;
  channels?: number;
  /** Optional external MediaStream (e.g., from demo audio) instead of microphone */
  externalStream?: MediaStream | null;
  /** Specific audio input device ID (null = use system default) */
  deviceId?: string | null;
}
interface UseRecorderReturn {
  isRecording: boolean;
  recordingTime: number;
  currentStream: MediaStream | null;
  fullAudioBlob: Blob | null;
  fullAudioUrl: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<Blob | null>;
}
export declare function useRecorder(config: UseRecorderConfig): UseRecorderReturn;
export {};