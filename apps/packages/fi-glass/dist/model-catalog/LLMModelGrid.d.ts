import { LLMModel } from "./types.js";
export interface LLMModelGridProps {
  models: readonly LLMModel[];
  loading: boolean;
  error: string | null;
  selectedId?: string | null;
  onSelect?: (modelId: string) => void;
  onEdit: (model: LLMModel) => void;
  onDeactivate: (model: LLMModel) => void;
  onToggleActive: (model: LLMModel) => void;
  onTest?: (model: LLMModel) => void;
  onRetry: () => void;
  onCreateFirst?: () => void;
  locale?: string;
}
export declare function LLMModelGrid({ models, loading, error, selectedId, onSelect, onEdit, onDeactivate, onToggleActive, onTest, onRetry, onCreateFirst, locale }: LLMModelGridProps): import("react").JSX.Element;