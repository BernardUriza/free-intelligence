export declare const FI_SIDEBAR_SECTION_CLASS = "fi-sidebar-section";
export declare const FI_SECTION_HEAD_CLASS = "fi-sidebar-section-head";
export declare const FI_SECTION_TITLE_CLASS = "fi-sidebar-section-title";
export declare const FI_SECTION_CARD_CLASS = "fi-sidebar-section--card";
export declare const FI_SECTION_FOOTER_CLASS = "fi-sidebar-section-footer";
export declare const FI_SECTION_SCROLL_CLASS = "fi-sidebar-section-scroll";
/** Inject the idempotent sidebar-section stylesheet (no-op on the server / if already present). */
export declare function ensureSidebarSectionStyle(): void;
/** Ensure the sidebar-section stylesheet is present for the lifetime of the component. */
export declare function useSidebarSectionStyle(): void;