import { CatalogSource, LLMProvider } from "./types.js";
export type ProviderOrSource = LLMProvider | CatalogSource | (string & {});
export interface ProviderLogoProps {
  provider: ProviderOrSource;
  size?: number;
  className?: string;
}
export declare function ProviderLogo({ provider, size, className }: ProviderLogoProps): import("react").JSX.Element;
/** The logo inside a tinted box; the tint follows the provider via `data-provider`. */
export declare function ProviderLogoBox({ provider, size, className }: ProviderLogoProps): import("react").JSX.Element;