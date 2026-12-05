/**
 * fi-glass · MessageModelBadge — the "powered by <model>" provenance chip.
 *
 * Rendered AUTOMATICALLY for any assistant message whose trace carries a model
 * (TranscriptMessages), like the author row. og118 owned a copy of this chip and
 * fed it `message.metadata.model` — a field NOTHING ever wrote (no consumer
 * emitted core's `meta` event, and persistence drops metadata anyway), so the
 * badge had never once rendered. The fix was upstream: the runner stamps the
 * model it actually used onto the result, the trace persists it, and the
 * framework renders it here. `renderBadge` remains the consumer's escape hatch.
 */
import { ChatMessage } from "@free-intelligence/core";
export interface MessageModelBadgeProps {
  model: string;
  /** Copy for the tooltip; `{model}` is substituted. */
  title?: string;
  label?: string;
}
export declare function MessageModelBadge({ model, title, label }: MessageModelBadgeProps): import("react").JSX.Element;
/** The badge for a stored message; nothing when the turn recorded no model. */
export declare function defaultMessageBadge(message: ChatMessage): import("react").JSX.Element | undefined;