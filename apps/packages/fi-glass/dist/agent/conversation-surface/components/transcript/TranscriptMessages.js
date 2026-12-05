"use client";
import { Fragment } from "react";
import { MessageContent } from "../../../../messages/MessageContent.js";
import { MessageBubble } from "../../../../messages/MessageBubble.js";
import { CopyButton } from "../../../../messages/CopyButton.js";
import { MessageImages } from "../../../../messages/MessageImages.js";
import { MessageReactions } from "../../../../messages/MessageReactions.js";
import { MessageAuthorHeader, defaultMessageHeader } from "../../../../messages/MessageAuthorHeader.js";
import { defaultMessageBadge } from "../../../../messages/MessageModelBadge.js";
import { DEFAULT_USER_AUTHOR } from "../../../useAgentConversation.js";
import { AgentPanel } from "../../../AgentPanel.js";
import { persistedTraceTurn } from "../../persistedTraceTurn.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/agent/conversation-surface/components/transcript/TranscriptMessages.tsx
/**
* fi-glass · conversation-surface/TranscriptMessages — the conversation body:
* completed turns (user + assistant) each in a bubble, then the live streaming
* turn (glass-box panel + streaming bubble).
*
* B3-FIGLASS-TRACE-PERSISTENCE-1 — an assistant message that carries a
* persisted glass-box trace re-renders the SAME AgentPanel above its answer,
* exactly as the live turn did, so reloading a conversation shows the
* execution and not just the result.
*/
function TranscriptMessages({ messages, turn, isStreaming, agentAuthor, userAuthor, showPersistedTrace, agentPanelProps, showCopyAction, renderHeader, messageLocale, renderBadge, renderActions, resolveBubbleClass, collapseUserMessages, collapseMaxHeight, showMoreLabel, showLessLabel, collapseToggleClassName }) {
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			flexDirection: "column",
			gap: "var(--fi-transcript-gap, 1rem)"
		},
		children: [messages.map((m, i) => {
			const traceTurn = showPersistedTrace && m.role === "assistant" ? persistedTraceTurn(m) : null;
			return /* @__PURE__ */ jsxs(Fragment, { children: [traceTurn && /* @__PURE__ */ jsx(AgentPanel, {
				turn: traceTurn,
				...agentPanelProps
			}), /* @__PURE__ */ jsxs(MessageBubble, {
				role: m.role,
				header: renderHeader ? renderHeader(m) : defaultMessageHeader(m, agentAuthor, userAuthor ?? DEFAULT_USER_AUTHOR, messageLocale),
				badge: renderBadge ? renderBadge(m) : defaultMessageBadge(m),
				actions: renderActions?.(m) ?? (showCopyAction ? /* @__PURE__ */ jsx(CopyButton, { content: m.content }) : void 0),
				isLatest: i === messages.length - 1,
				className: resolveBubbleClass(m),
				children: [
					/* @__PURE__ */ jsx(MessageImages, { images: m.images }),
					/* @__PURE__ */ jsx(MessageContent, {
						isUser: m.role === "user",
						content: m.content,
						collapsible: collapseUserMessages && m.role === "user",
						collapsedMaxHeight: collapseMaxHeight,
						showMoreLabel,
						showLessLabel,
						collapseToggleClassName
					}),
					/* @__PURE__ */ jsx(MessageReactions, { reactions: m.reactions })
				]
			})] }, `${m.timestamp}-${i}`);
		}), isStreaming && /* @__PURE__ */ jsxs("div", {
			style: {
				display: "flex",
				flexDirection: "column",
				gap: "var(--fi-transcript-gap, 1rem)"
			},
			children: [/* @__PURE__ */ jsx("div", {
				"data-fi-live-trace": "",
				style: {
					position: "sticky",
					top: 0,
					zIndex: 1
				},
				children: /* @__PURE__ */ jsx(AgentPanel, {
					turn,
					...agentPanelProps
				})
			}), turn.text && /* @__PURE__ */ jsx(MessageBubble, {
				role: "assistant",
				header: /* @__PURE__ */ jsx(MessageAuthorHeader, { author: turn.author ?? agentAuthor }),
				className: resolveBubbleClass({
					role: "assistant",
					content: turn.text,
					timestamp: ""
				}),
				children: /* @__PURE__ */ jsx(MessageContent, {
					isUser: false,
					content: turn.text,
					isStreaming: true
				})
			})]
		})]
	});
}
export { TranscriptMessages };

//# sourceMappingURL=TranscriptMessages.js.map