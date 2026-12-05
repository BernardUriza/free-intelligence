// recordrtc ships no declarations; this is the slice fi-glass uses. It is an optional peer.
declare module 'recordrtc' {
  export interface RecordRtcInstance {
    startRecording(): void;
    pauseRecording(): void;
    resumeRecording(): void;
    stopRecording(onStopped: () => void): void;
    getBlob(): Blob;
    getState(): string;
  }

  export interface RecordRtcConstructor {
    new (stream: MediaStream, options: Record<string, unknown>): RecordRtcInstance;
    StereoAudioRecorder: unknown;
  }

  const RecordRTC: RecordRtcConstructor;
  export default RecordRTC;
}
