import { ModelCatalogNotify, ModelCatalogStore, RunningModelsResponse, SystemResources } from "./types.js";
export interface UseSystemResourcesOptions {
  /** 0 disables polling. */
  pollIntervalMs?: number;
  notify?: ModelCatalogNotify;
}
export interface SystemResourcesState {
  resources: SystemResources | null;
  running: RunningModelsResponse | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  unload: (modelName: string) => Promise<void>;
  unloading: string | null;
}
export declare function useSystemResources(store: Pick<ModelCatalogStore, 'getSystemResources' | 'listRunningModels' | 'unloadRunningModel'>, { pollIntervalMs, notify }?: UseSystemResourcesOptions): SystemResourcesState;