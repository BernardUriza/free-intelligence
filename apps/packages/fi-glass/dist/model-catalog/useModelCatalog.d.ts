import { CatalogModel, CatalogSource, ModelCatalogConfirm, ModelCatalogNotify, ModelCatalogStore } from "./types.js";
export type CatalogFilter = CatalogSource | 'all' | 'installed';
export type CatalogSourceStatus = 'idle' | 'loading' | 'loaded' | 'error';
export interface CatalogSourceState {
  status: CatalogSourceStatus;
  models: CatalogModel[];
  error?: string;
}
export interface UseModelCatalogOptions {
  /** The catalog loads when this turns true and aborts in-flight listings when it turns false. */
  open: boolean;
  /** Called after an install, removal or sync changed what the registry holds. */
  onModelsChanged?: () => void;
  confirm?: ModelCatalogConfirm;
  notify?: ModelCatalogNotify;
  removeConfirmMessage?: (model: CatalogModel) => string;
}
export declare const defaultRemoveCatalogMessage: (model: CatalogModel) => string;
export declare function useModelCatalog(store: Pick<ModelCatalogStore, 'listCatalog' | 'installCatalogModel' | 'removeCatalogModel' | 'createModel'>, { open, onModelsChanged, confirm, notify, removeConfirmMessage }: UseModelCatalogOptions): {
  sourceStates: Record<CatalogSource, CatalogSourceState>;
  filter: CatalogFilter;
  setFilter: import("react").Dispatch<import("react").SetStateAction<CatalogFilter>>;
  searchQuery: string;
  setSearchQuery: import("react").Dispatch<import("react").SetStateAction<string>>;
  maxSizeGb: number | undefined;
  setMaxSizeGb: import("react").Dispatch<import("react").SetStateAction<number | undefined>>;
  installing: Record<string, number>;
  installErrors: Record<string, string>;
  syncing: boolean;
  allModels: CatalogModel[];
  models: CatalogModel[];
  featuredModels: CatalogModel[];
  displayedModels: CatalogModel[];
  installedCount: number;
  loading: boolean;
  allLoaded: boolean;
  allErrors: boolean;
  reload: () => void;
  install: (model: CatalogModel) => Promise<void>;
  remove: (model: CatalogModel) => Promise<boolean>;
  syncInstalled: () => Promise<void>;
};
export type ModelCatalogState = ReturnType<typeof useModelCatalog>;