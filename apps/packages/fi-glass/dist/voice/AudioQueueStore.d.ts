import { AudioArtifact, StoredAudioArtifact } from "./audioArtifact.js";
export interface AudioQueueStoreOptions {
  dbName?: string;
  storeName?: string;
}
export declare class AudioQueueStore {
  private readonly dbName;
  private readonly storeName;
  private dbPromise;
  constructor(opts?: AudioQueueStoreOptions);
  private open;
  private run;
  list(): Promise<StoredAudioArtifact[]>;
  get(id: string): Promise<StoredAudioArtifact | null>;
  put(artifact: StoredAudioArtifact): Promise<void>;
  updateMeta(id: string, patch: Partial<Omit<AudioArtifact, 'id' | 'blob'>>): Promise<void>;
  delete(id: string): Promise<void>;
  clear(): Promise<void>;
}