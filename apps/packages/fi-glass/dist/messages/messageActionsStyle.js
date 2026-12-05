"use client";
import { useInsertionEffect } from "react";
import { ensureStyleSheet } from "../style/ensureStyleSheet.js";
// src/messages/messageActionsStyle.ts
/**
* fi-glass · per-message actions reveal (CONV-MOBILE-RECLAIM-1).
*
* The actions row (copy, speak, whatever the consumer injects) must not spend
* permanent viewport on every message. One injected idempotent sheet — same
* present-once SSR-safe mechanism as sidebarItemStyle — owns the reveal:
*
*  - Fine pointers (desktop): the row keeps its space (no layout shift) and
*    fades in on row hover or when any action has keyboard focus.
*  - Coarse pointers (touch): the row is collapsed entirely and appears for
*    (a) the LAST message of the thread — the one acted on most, always ready —
*    (b) a row the user tapped (`data-fi-actions-open`, toggled by the bubble).
*
* Buttons keep their aria-labels and DOM presence on fine pointers, so
* keyboard/screen-reader flows are unchanged where they exist.
*/
const FI_MSG_ACTIONS_CLASS = "fi-msg-actions";
const FI_MSG_FOOTER_CLASS = "fi-msg-footer";
const FI_MSG_BADGE_CLASS = "fi-msg-badge";
const MESSAGE_ACTIONS_STYLE_ID = "fi-msg-actions-style";
const CSS = `
.${FI_MSG_FOOTER_CLASS} {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 0.5rem;
  margin-top: 0.25rem;
}
.${FI_MSG_BADGE_CLASS} {
  min-width: 0;
}
@media (hover: hover) and (pointer: fine) {
  .${FI_MSG_ACTIONS_CLASS} {
    opacity: 0;
    transition: opacity 0.15s ease;
  }
  article:hover > .${FI_MSG_FOOTER_CLASS} > .${FI_MSG_ACTIONS_CLASS},
  .${FI_MSG_ACTIONS_CLASS}:focus-within {
    opacity: 1;
  }
}
@media (pointer: coarse) {
  /* Visually hidden, not display:none: a keyboard or VoiceOver on a touch device
     still reaches every message's actions, and focusing one reveals the row. */
  .${FI_MSG_ACTIONS_CLASS} {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  article[data-fi-last-message] > .${FI_MSG_FOOTER_CLASS} > .${FI_MSG_ACTIONS_CLASS},
  article[data-fi-actions-open] > .${FI_MSG_FOOTER_CLASS} > .${FI_MSG_ACTIONS_CLASS},
  .${FI_MSG_ACTIONS_CLASS}:focus-within {
    position: static;
    width: auto;
    height: auto;
    overflow: visible;
    clip-path: none;
    white-space: normal;
  }
  article:not([data-fi-last-message]):not([data-fi-actions-open]) > .${FI_MSG_FOOTER_CLASS}:not(:has(> .${FI_MSG_BADGE_CLASS})):not(:focus-within) {
    margin-top: 0;
  }
}
`;
/** Inject the idempotent message-actions stylesheet (no-op on the server / if present). */
function ensureMessageActionsStyle() {
	ensureStyleSheet(MESSAGE_ACTIONS_STYLE_ID, CSS);
}
/** Ensure the message-actions stylesheet is present for the component's lifetime. */
function useMessageActionsStyle() {
	useInsertionEffect(() => {
		ensureMessageActionsStyle();
	}, []);
}
export { FI_MSG_ACTIONS_CLASS, FI_MSG_BADGE_CLASS, FI_MSG_FOOTER_CLASS, ensureMessageActionsStyle, useMessageActionsStyle };

//# sourceMappingURL=messageActionsStyle.js.map