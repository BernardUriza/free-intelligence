"use client";
import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { markdownStyles, messageStyles } from "./styles.js";
import { normalizeStreamedMarkdown } from "./normalizeStreamedMarkdown.js";
import { CollapsibleText } from "./CollapsibleText.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/messages/MessageContent.tsx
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
/** Default markdown component overrides (glass styling).
* Props are inferred from the Partial<Components> context so each slot
* accepts ExtraProps (node?) without an explicit annotation. */
const mdComponents = {
	p: ({ children }) => /* @__PURE__ */ jsx("p", {
		className: markdownStyles.p,
		children
	}),
	strong: ({ children }) => /* @__PURE__ */ jsx("strong", {
		className: markdownStyles.strong,
		children
	}),
	em: ({ children }) => /* @__PURE__ */ jsx("em", {
		className: markdownStyles.em,
		children
	}),
	code: ({ children }) => /* @__PURE__ */ jsx("code", {
		className: markdownStyles.code,
		children
	}),
	pre: ({ children }) => /* @__PURE__ */ jsx("pre", {
		className: markdownStyles.pre,
		children
	}),
	ul: ({ children }) => /* @__PURE__ */ jsx("ul", {
		className: markdownStyles.ul,
		children
	}),
	ol: ({ children }) => /* @__PURE__ */ jsx("ol", {
		className: markdownStyles.ol,
		children
	}),
	li: ({ children }) => /* @__PURE__ */ jsx("li", {
		className: markdownStyles.li,
		children
	}),
	h1: ({ children }) => /* @__PURE__ */ jsx("h1", {
		className: markdownStyles.h1,
		children
	}),
	h2: ({ children }) => /* @__PURE__ */ jsx("h2", {
		className: markdownStyles.h2,
		children
	}),
	h3: ({ children }) => /* @__PURE__ */ jsx("h3", {
		className: markdownStyles.h3,
		children
	}),
	blockquote: ({ children }) => /* @__PURE__ */ jsx("blockquote", {
		className: markdownStyles.blockquote,
		children
	}),
	a: ({ href, children }) => /* @__PURE__ */ jsx("a", {
		href,
		className: markdownStyles.link,
		target: "_blank",
		rel: "noopener noreferrer",
		children
	})
};
function defaultRenderMarkdown(content) {
	return /* @__PURE__ */ jsx(ReactMarkdown, {
		remarkPlugins: [remarkGfm, remarkBreaks],
		components: mdComponents,
		children: normalizeStreamedMarkdown(content)
	});
}
const MessageContent = memo(function MessageContent({ isUser, content, isStreaming = false, renderMarkdown = defaultRenderMarkdown, collapsible = false, collapsedMaxHeight, showMoreLabel, showLessLabel, collapseToggleClassName }) {
	const { content: styles } = messageStyles;
	const body = isUser ? /* @__PURE__ */ jsx("p", {
		className: "whitespace-pre-wrap",
		children: content
	}) : renderMarkdown(content);
	return /* @__PURE__ */ jsxs("div", {
		className: `${styles.base} ${isUser ? styles.user : styles.assistant} ${styles.indent}`,
		children: [collapsible && !isStreaming ? /* @__PURE__ */ jsx(CollapsibleText, {
			maxHeight: collapsedMaxHeight,
			showMoreLabel,
			showLessLabel,
			toggleClassName: collapseToggleClassName,
			children: body
		}) : body, isStreaming && /* @__PURE__ */ jsx("span", { className: "inline-block w-1.5 h-4 bg-amber-400/80 ml-0.5 animate-pulse rounded-sm" })]
	});
});
export { MessageContent };

//# sourceMappingURL=MessageContent.js.map