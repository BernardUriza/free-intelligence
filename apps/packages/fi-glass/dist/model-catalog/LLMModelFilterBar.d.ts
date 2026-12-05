import { LLMProvider } from "./types.js";
export interface LLMModelFilterBarProps {
  provider: LLMProvider | '';
  onProviderChange: (provider: LLMProvider | '') => void;
  includeInactive: boolean;
  onIncludeInactiveChange: (includeInactive: boolean) => void;
}
export declare function LLMModelFilterBar({ provider, onProviderChange, includeInactive, onIncludeInactiveChange }: LLMModelFilterBarProps): import("react").JSX.Element;