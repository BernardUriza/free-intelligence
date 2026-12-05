import { LLMModel } from "./types.js";
export interface LLMModelCardProps {
  model: LLMModel;
  selected?: boolean;
  onSelect?: () => void;
  onEdit: () => void;
  onDeactivate: () => void;
  onToggleActive: () => void;
  /** Omit to hide the test action. It is offered only on active models. */
  onTest?: () => void;
  locale?: string;
}
export declare function LLMModelCard({ model, selected, onSelect, onEdit, onDeactivate, onToggleActive, onTest, locale }: LLMModelCardProps): import("react").JSX.Element;