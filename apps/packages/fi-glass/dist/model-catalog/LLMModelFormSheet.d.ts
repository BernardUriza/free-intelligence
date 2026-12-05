import { LLMModel, ModelCatalogStore } from "./types.js";
export interface LLMModelFormSheetProps {
  /** Present = edit that model; absent = create a new one. */
  model?: LLMModel;
  store: Pick<ModelCatalogStore, 'createModel' | 'updateModel'>;
  onClose: () => void;
  onSaved: (model: LLMModel) => void;
}
export declare function sanitizeModelId(value: string): string;
export declare function LLMModelFormSheet({ model, store, onClose, onSaved }: LLMModelFormSheetProps): import("react").JSX.Element;