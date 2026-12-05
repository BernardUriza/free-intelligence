/** Base class for a composer control — compose it, never replace the consumer's class. */
export declare const FI_COMPOSER_ACTION_CLASS = "fi-composer-action";
/** Variant classes: `primary` is the send-shaped square, `secondary` the pill chip. */
export declare const FI_COMPOSER_ACTION_VARIANT_CLASS: {
  readonly primary: "fi-composer-action--primary";
  readonly secondary: "fi-composer-action--secondary";
};
export type ComposerActionVariant = keyof typeof FI_COMPOSER_ACTION_VARIANT_CLASS;
/** Class for the text beside a control's icon; hidden when the composer is compact. */
export declare const FI_COMPOSER_ACTION_LABEL_CLASS = "fi-composer-action-label";
/** Inject the idempotent composer-action stylesheet (no-op on the server / if already present). */
export declare function ensureComposerActionStyle(): void;
/** Ensure the composer-action stylesheet is present for the lifetime of a control. */
export declare function useComposerActionStyle(): void;
/** Compose the action classes with an optional consumer class (additive, order-stable). */
export declare function withComposerAction(variant: ComposerActionVariant, className?: string): string;