/**
 * fi-glass · MessageAuthorHeader — the default "who said this" row: avatar token,
 * author name, time.
 *
 * The framework renders it AUTOMATICALLY for every bubble (TranscriptMessages),
 * off `ChatMessage.author` — a consumer does not opt in. og118 previously fed
 * the bubble a `renderHeader` that hardcoded the string "og118", so every answer
 * — including one produced by a selected element like Yodo — was attributed to
 * the app itself. Authorship is a property of the message, not of the consumer's
 * render slot, so the framework owns the row and the consumer owns only styling.
 *
 * `renderHeader` still exists as an ESCAPE HATCH (a shell that wants a different
 * anatomy), but the default is no longer "nothing".
 */
import { ChatMessage, MessageAuthor } from "@free-intelligence/core";
export interface MessageAuthorHeaderProps {
  author: MessageAuthor;
  /** ISO timestamp; rendered as a short local time when parseable. */
  timestamp?: string;
  /** Drives the avatar palette (user vs assistant). */
  isUser?: boolean;
  /** BCP-47 locale for the time (defaults to the runtime's). */
  locale?: string;
}
export declare function MessageAuthorHeader({ author, timestamp, isUser, locale }: MessageAuthorHeaderProps): import("react").JSX.Element;
/**
 * The header for a stored message. A message written BEFORE authorship was part
 * of the contract carries none — it still gets attributed, from the side it sits
 * on: the agent's identity for an assistant bubble, the human's for a user one.
 * No bubble renders anonymous, ever.
 */
export declare function defaultMessageHeader(message: ChatMessage, agentAuthor: MessageAuthor, userAuthor: MessageAuthor, locale?: string): import("react").JSX.Element;