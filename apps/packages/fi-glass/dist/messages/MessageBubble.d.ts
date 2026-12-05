/**
 * fi-glass · MessageBubble — generic message layout shell.
 *
 * Reproduces aurity's `<article>` message row EXACTLY, but every app-specific
 * region is a slot. The bubble owns ONLY structure + spacing; it knows nothing
 * about auth, personas, TTS, reasoning, or model badges.
 *
 * CONFIGURABILITY (fire test): turn off any region by passing nothing; change
 * any region's content by passing your own node. Nothing here needs editing to
 * reshape a message.
 *
 *   header   → avatar + author/meta row     (omit to hide)
 *   reasoning→ chain-of-thought block        (omit to hide)
 *   children → the message body              (required: e.g. <MessageContent/>)
 *   badge    → model/provenance chip          (omit to hide)
 *   actions  → hover toolbar (copy, TTS…)     (omit to hide)
 */
import { ReactNode } from "react";
export interface MessageBubbleProps {
  /** Drives alignment/background (user vs assistant). */
  role: 'user' | 'assistant';
  /** The message body (required). */
  children: ReactNode;
  /** Avatar + author/timestamp row. */
  header?: ReactNode;
  /** Reasoning / chain-of-thought block (rendered above the body). */
  reasoning?: ReactNode;
  /** Badge/chip rendered below the body (e.g. model, sources). */
  badge?: ReactNode;
  /** Hover action toolbar (e.g. copy, speak). */
  actions?: ReactNode;
  /** Marks the thread's last message: on touch its actions stay visible without
   * a tap (CONV-MOBILE-RECLAIM-1). */
  isLatest?: boolean;
  /** Extra classes appended to the article. */
  className?: string;
  /** Accessible label for the article. */
  ariaLabel?: string;
}
export declare const MessageBubble: import("react").NamedExoticComponent<MessageBubbleProps>;