/**
 * RecordRTC-based Audio Recorder Factory
 *
 * Uses stop/start loop pattern to generate chunks with valid headers.
 * Each chunk is a COMPLETE recording with full EBML/WAV headers.
 *
 * Why RecordRTC only (no MediaRecorder fallback):
 * - MediaRecorder generates headerless chunks after chunk 0
 * - OpenAI Whisper rejects headerless chunks with 400 error
 * - A broken fallback is worse than a clear error
 *
 * File: apps/aurity/lib/recording/makeRecorder.ts
 * Updated: 2025-12-11 (Removed broken MediaRecorder fallback)
 */

import type { RecordRtcInstance } from 'recordrtc';
import { loadRecordRtc } from './loadRecordRtc';

export type ChunkHandler = (blob: Blob) => void;

export interface RecorderOptions {
  timeSlice?: number;      // Chunk duration in ms (default: 3000)
  sampleRate?: number;     // Desired sample rate (default: 16000)
  channels?: number;       // Audio channels (default: 1 = mono)
}

export interface Recorder {
  start: () => void;
  stop: () => Promise<Blob>;
  kind: 'recordrtc';
}

/**
 * Create audio recorder with chunk support using RecordRTC.
 *
 * Uses stop/start loop pattern:
 * 1. Record for N seconds
 * 2. Stop recording → generates complete file with headers
 * 3. Get blob → chunk has all headers (EBML/WAV)
 * 4. Start new recording → next chunk also complete
 *
 * @param stream MediaStream from getUserMedia
 * @param onChunk Callback for each chunk (timeslice interval)
 * @param opts Recording options
 * @returns Recorder instance
 * @throws Error if RecordRTC import fails
 */
export async function makeRecorder(
  stream: MediaStream,
  onChunk: ChunkHandler,
  opts?: RecorderOptions
): Promise<Recorder> {
  const timeSlice = opts?.timeSlice;
  const channels = opts?.channels ?? 1;

  const RecordRTC = await loadRecordRtc();

  // Select best MIME type (WAV is most compatible with all STT providers)
  const mimeType = 'audio/wav';

  let currentRecorder: RecordRtcInstance | null = null;
  let loopTimer: NodeJS.Timeout | null = null;
  let isActive = false;

  const createRecorder = () => {
    return new RecordRTC(stream, {
      type: 'audio',
      recorderType: RecordRTC.StereoAudioRecorder,
      mimeType,
      numberOfAudioChannels: channels,
      desiredSampRate: opts?.sampleRate ?? 16000,
      disableLogs: true,
    });
  };

  const startLoop = async () => {
    if (!isActive) return;

    const recorder = createRecorder();
    currentRecorder = recorder;
    recorder.startRecording();

    // Only schedule loop if timeSlice is provided
    if (timeSlice && timeSlice > 0) {
      loopTimer = setTimeout(async () => {
        if (currentRecorder !== recorder || !isActive) return;

        recorder.stopRecording(() => {
          if (!isActive) return;

          const blob = recorder.getBlob();

          if (blob && blob.size > 0) {
            onChunk(blob);
          }

          if (isActive) {
            startLoop();
          }
        });
      }, timeSlice);
    }
  };

  return {
    start: () => {
      isActive = true;
      startLoop();
    },
    stop: () =>
      new Promise<Blob>((resolve) => {
        isActive = false;

        if (loopTimer) {
          clearTimeout(loopTimer);
          loopTimer = null;
        }

        const recorder = currentRecorder;
        if (recorder) {
          recorder.stopRecording(() => resolve(recorder.getBlob()));
        } else {
          resolve(new Blob([], { type: mimeType }));
        }
      }),
    kind: 'recordrtc' as const,
  };
}
