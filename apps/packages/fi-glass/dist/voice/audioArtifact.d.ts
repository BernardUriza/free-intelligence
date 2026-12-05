export type AudioArtifactState = 'recording' | 'paused' | 'stopping' | 'saved' | 'queued' | 'uploading' | 'transcribing' | 'transcribed' | 'archived' | 'failed' | 'deleted';
export interface AudioArtifact {
  id: string;
  mime: string;
  size: number;
  durationMs?: number;
  createdAt: string;
  updatedAt: string;
  state: AudioArtifactState;
  transcript?: string;
  errorMessage?: string;
}
export interface StoredAudioArtifact extends AudioArtifact {
  blob: Blob;
}
export interface AudioQueuePolicy {
  maxItems: number;
  maxBytes: number;
  maxBytesPerItem: number;
}
export declare const AUDIO_QUEUE_DEFAULTS: AudioQueuePolicy;
export declare function makeArtifactId(): string;
export declare function isPending(a: AudioArtifact): boolean;
export declare function isTerminal(a: AudioArtifact): boolean;
export declare function artifactLabel(state: AudioArtifactState): string;
export declare function formatArtifactSize(bytes: number): string;
export declare function formatArtifactDuration(ms?: number): string;