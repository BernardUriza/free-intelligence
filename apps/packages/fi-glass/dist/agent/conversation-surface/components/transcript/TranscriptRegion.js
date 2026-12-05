"use client";
import { useStickToBottom } from "use-stick-to-bottom";
import { ScrollToBottomButton } from "../../../ScrollToBottomButton.js";
import { TranscriptMessages } from "./TranscriptMessages.js";
import { TurnErrorBanner } from "./TurnErrorBanner.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/agent/conversation-surface/components/transcript/TranscriptRegion.tsx
/**
* fi-glass · conversation-surface/TranscriptRegion — the scrollable top half of
* the surface: pin-to-bottom scroll container (B3-FIGLASS-12), fluid center cap
* on the INNER wrapper (B3-FIGLASS-15: the scrollbar stays at the viewport
* edge), the empty-state / transcript switch, the recoverable turn-error
* banner (B3-FIGLASS-8) and the floating jump-to-latest button.
*
* Contract shape (REGION-PROPS-1, kills the 20-prop thread-through): the
* region takes the surface's whole public props object as `surface` — it reads
* its slice and resolves ITS copy defaults — plus the orchestrator-owned
* conversation slice and the shared layout inset. Region-local derivations
* (idle, per-bubble class resolution) live here, not upstairs; the
* use-stick-to-bottom instance is owned outright — no scroll state leaks up.
*/
function TranscriptRegion({ surface, conversation, contentInset }) {
	const { messages, turn, author, isStreaming, turnError, turnNotice, dismissNotice, retry, dismissError, persistError, retryPersist, dismissPersistError } = conversation;
	const { emptyState, agentPanelProps, renderHeader, renderBadge, renderActions, messageLocale, messageBubbleClassName, collapseMaxHeight, showMoreLabel, showLessLabel, collapseToggleClassName, errorClassName, noticeClassName, retryButtonClassName, dismissButtonClassName, scrollToBottomClassName, scrollToBottomIconClassName, showPersistedTrace = true, showCopyAction = false, collapseUserMessages = true, autoScroll = true, retryLabel = "Reintentar", dismissLabel = "Descartar", persistRetryLabel = "Reintentar guardar", scrollToBottomLabel = "Ir al final" } = surface;
	const resolveBubbleClass = (message) => typeof messageBubbleClassName === "function" ? messageBubbleClassName(message) : messageBubbleClassName;
	const idle = messages.length === 0 && !isStreaming && turn.status === "thinking" && !turn.plan && turn.steps.length === 0 && !turn.text;
	const stick = useStickToBottom({
		initial: "instant",
		resize: "smooth"
	});
	return /* @__PURE__ */ jsxs("div", {
		style: {
			position: "relative",
			flex: 1,
			minHeight: 0,
			display: "flex",
			flexDirection: "column"
		},
		children: [/* @__PURE__ */ jsx("div", {
			ref: autoScroll ? stick.scrollRef : void 0,
			className: "fi-transcript-scroll",
			style: {
				flex: 1,
				overflowY: "auto",
				padding: "var(--fi-transcript-pad, 1.25rem 1rem)"
			},
			children: /* @__PURE__ */ jsxs("div", {
				ref: autoScroll ? stick.contentRef : void 0,
				style: {
					maxWidth: contentInset,
					margin: "0 auto",
					width: "100%"
				},
				children: [
					idle ? emptyState : /* @__PURE__ */ jsx(TranscriptMessages, {
						messages,
						turn,
						agentAuthor: author,
						isStreaming,
						showPersistedTrace,
						agentPanelProps,
						showCopyAction,
						renderHeader,
						messageLocale,
						renderBadge,
						renderActions,
						resolveBubbleClass,
						collapseUserMessages,
						collapseMaxHeight,
						showMoreLabel,
						showLessLabel,
						collapseToggleClassName
					}),
					turnError && /* @__PURE__ */ jsx(TurnErrorBanner, {
						error: turnError,
						onRetry: retry,
						onDismiss: dismissError,
						className: errorClassName,
						retryLabel,
						dismissLabel,
						retryButtonClassName,
						dismissButtonClassName
					}),
					turnNotice && !turnError && /* @__PURE__ */ jsx(TurnErrorBanner, {
						error: turnNotice,
						tone: "info",
						onDismiss: dismissNotice,
						className: noticeClassName ?? errorClassName,
						dismissLabel,
						dismissButtonClassName
					}),
					persistError && /* @__PURE__ */ jsx(TurnErrorBanner, {
						error: persistError,
						onRetry: retryPersist,
						onDismiss: dismissPersistError,
						className: errorClassName,
						retryLabel: persistRetryLabel,
						dismissLabel,
						retryButtonClassName,
						dismissButtonClassName
					})
				]
			})
		}), autoScroll && !stick.isAtBottom && /* @__PURE__ */ jsx(ScrollToBottomButton, {
			onClick: () => void stick.scrollToBottom(),
			label: scrollToBottomLabel,
			className: scrollToBottomClassName,
			iconClassName: scrollToBottomIconClassName
		})]
	});
}
export { TranscriptRegion };

//# sourceMappingURL=TranscriptRegion.js.map