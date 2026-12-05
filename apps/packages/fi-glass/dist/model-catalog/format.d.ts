import { CatalogModel, CatalogSource, CostTier, LLMModelCreate, LLMProvider, QuantizationType } from "./types.js";
export declare const PROVIDER_INFO: Record<LLMProvider, {
  label: string;
}>;
export declare const COST_TIER_INFO: Record<CostTier, {
  label: string;
  symbol: string;
}>;
export declare const SOURCE_INFO: Record<CatalogSource, {
  label: string;
}>;
export declare const QUANT_INFO: Record<QuantizationType, {
  label: string;
  quality: string;
}>;
export declare const CATALOG_SOURCES: readonly CatalogSource[];
export declare const FEATURED_MODEL_IDS: readonly string[];
export declare const CATALOG_SIZE_OPTIONS: readonly {
  value: string;
  label: string;
}[];
export declare function isLocalProvider(provider: LLMProvider): boolean;
export declare function formatBytes(bytes: number): string;
export declare function formatCount(n: number): string;
export declare function formatTimeUntil(iso: string | null, now?: Date): string;
export declare function usageLevel(percent: number): 'ok' | 'warn' | 'danger' | 'critical';
/** The registry entry an installed catalog model becomes (always a local, low-cost Ollama model). */
export declare function catalogModelToCreate(model: CatalogModel): LLMModelCreate;