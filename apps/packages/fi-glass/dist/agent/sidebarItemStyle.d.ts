export declare const FI_SIDEBAR_ITEM_CLASS = "fi-sidebar-item";
export declare const FI_ITEM_TITLE_CLASS = "fi-sidebar-item-title";
export declare const FI_ITEM_SUBTITLE_CLASS = "fi-sidebar-item-subtitle";
export declare const FI_ITEM_META_CLASS = "fi-sidebar-item-meta";
export declare const FI_ITEM_ACTION_CLASS = "fi-item-action";
export declare const FI_RESOURCE_RENAME_INPUT_CLASS = "fi-resource-rename-input";
/** Inject the idempotent sidebar-item stylesheet (no-op on the server / if already present). */
export declare function ensureSidebarItemStyle(): void;
/** Ensure the sidebar-item stylesheet is present for the lifetime of the component. */
export declare function useSidebarItemStyle(): void;