import { CatalogModel, CatalogSource, ModelCatalogConfirm, ModelCatalogNotify, ModelCatalogStore } from "./types.js";
export interface ModelCatalogDrawerProps {
  open: boolean;
  onClose: () => void;
  store: Pick<ModelCatalogStore, 'listCatalog' | 'installCatalogModel' | 'removeCatalogModel' | 'createModel'>;
  onModelsChanged?: () => void;
  confirm?: ModelCatalogConfirm;
  notify?: ModelCatalogNotify;
  /** Sources whose installed models can be deleted from disk. aurity's backend only removes from Ollama. */
  removableSources?: readonly CatalogSource[];
}
export declare function ModelCatalogDrawer({ open, onClose, store, onModelsChanged, confirm, notify, removableSources }: ModelCatalogDrawerProps): import("react").JSX.Element | null;
export interface CatalogModelRowProps {
  model: CatalogModel;
  /** Download percent while installing; undefined when idle. */
  progress?: number;
  error?: string;
  featured?: boolean;
  selected?: boolean;
  navigable?: boolean;
  removable?: boolean;
  onInstall: () => void;
  onRemove: () => void;
}
export declare function CatalogModelRow({ model, progress, error, featured, selected, navigable, removable, onInstall, onRemove }: CatalogModelRowProps): import("react").JSX.Element;