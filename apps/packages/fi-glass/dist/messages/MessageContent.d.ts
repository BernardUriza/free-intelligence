/**
 * fi-glass · MessageContent — rendered message body primitive.
 *
 * User messages: plain text (whitespace preserved).
 * Assistant messages: markdown (react-markdown + remark-gfm by default).
 *
 * CONFIGURABILITY (fire test): an app swaps the markdown engine via the
 * `renderMarkdown` slot without touching fi-glass. Default reproduces aurity's
 * exact markdown component overrides.
 */
import { ReactNode } from "react";
export interface MessageContentProps {
  /** Is this a user message */
  isUser: boolean;
  /** Message content */
  content: string;
  /** Show streaming cursor */
  isStreaming?: boolean;
  /** Override how assistant content is rendered (default: markdown). */
  renderMarkdown?: (content: string) => ReactNode;
  /**
   * B3-FIGLASS-12 — clamp long content behind a "show more" disclosure
   * (ChatGPT parity for long pasted user messages). Never combine with
   * `isStreaming`: a live answer must stay fully visible while it grows.
   */
  collapsible?: boolean;
  /** Collapsed max height in px when `collapsible`. Default 264. */
  collapsedMaxHeight?: number;
  /** Disclosure copy (app-owned). Defaults: "Mostrar más" / "Mostrar menos". */
  showMoreLabel?: string;
  showLessLabel?: string;
  /** Class for the disclosure toggle button. */
  collapseToggleClassName?: string;
}
export declare const MessageContent: import("react").NamedExoticComponent<MessageContentProps>;