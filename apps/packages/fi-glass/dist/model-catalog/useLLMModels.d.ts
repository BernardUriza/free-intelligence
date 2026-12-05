import { LLMModel, LLMProvider, ModelCatalogConfirm, ModelCatalogNotify, ModelCatalogStore } from "./types.js";
export interface UseLLMModelsOptions {
  confirm?: ModelCatalogConfirm;
  notify?: ModelCatalogNotify;
  deactivateConfirmMessage?: (model: LLMModel) => string;
}
export interface LLMModelCollection {
  models: LLMModel[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  selectedId: string | null;
  setSelectedId: (modelId: string | null) => void;
  includeInactive: boolean;
  setIncludeInactive: (value: boolean) => void;
  provider: LLMProvider | '';
  setProvider: (value: LLMProvider | '') => void;
  /** Insert or replace by id (after a create or an edit). */
  upsert: (model: LLMModel) => void;
  /** Confirms, then soft-deletes through `store.deactivateModel`. Resolves true only if it happened. */
  deactivate: (model: LLMModel) => Promise<boolean>;
  toggleActive: (model: LLMModel) => Promise<void>;
  actionError: string | null;
  clearActionError: () => void;
}
export declare const defaultDeactivateMessage: (model: LLMModel) => string;
export declare function useLLMModels(store: Pick<ModelCatalogStore, 'listModels' | 'updateModel' | 'deactivateModel'>, { confirm, notify, deactivateConfirmMessage }?: UseLLMModelsOptions): LLMModelCollection;