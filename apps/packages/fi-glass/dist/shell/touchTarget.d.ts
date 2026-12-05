export declare const FI_TOUCH_TARGET_CLASS = "fi-touch-target";
/** Inject the idempotent touch-target stylesheet (no-op on the server / if already present). */
export declare function ensureTouchTargetStyle(): void;
/** Ensure the touch-target stylesheet is present for the lifetime of a control. */
export declare function useTouchTargetStyle(): void;
/** Compose {@link FI_TOUCH_TARGET_CLASS} with an optional consumer class (additive, order-stable). */
export declare function withTouchTarget(className?: string): string;