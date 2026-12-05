export declare const FI_MSG_ACTIONS_CLASS = "fi-msg-actions";
export declare const FI_MSG_FOOTER_CLASS = "fi-msg-footer";
export declare const FI_MSG_BADGE_CLASS = "fi-msg-badge";
/** Inject the idempotent message-actions stylesheet (no-op on the server / if present). */
export declare function ensureMessageActionsStyle(): void;
/** Ensure the message-actions stylesheet is present for the component's lifetime. */
export declare function useMessageActionsStyle(): void;