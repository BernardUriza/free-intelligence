/** Inject the idempotent density/spacing stylesheet (no-op on the server / if already present). */
export declare function ensureDensityStyle(): void;
/** Ensure the density/spacing stylesheet is present for the lifetime of the component. */
export declare function useDensityStyle(): void;