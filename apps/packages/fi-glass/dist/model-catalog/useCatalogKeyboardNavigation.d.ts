import { CatalogModel } from "./types.js";
export interface UseCatalogKeyboardNavigationOptions {
  open: boolean;
  models: readonly CatalogModel[];
  installing: Record<string, number>;
  onInstall: (model: CatalogModel) => void;
}
/**
 * `/` focuses search; arrows and Enter drive the list only while the search box or the sheet itself
 * has focus, so a focused button, select or another dialog keeps its own keys.
 */
export declare function useCatalogKeyboardNavigation({ open, models, installing, onInstall }: UseCatalogKeyboardNavigationOptions): {
  selectedIndex: number;
  listRef: import("react").RefObject<HTMLDivElement | null>;
  searchRef: import("react").RefObject<HTMLInputElement | null>;
};