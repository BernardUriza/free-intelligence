"use client";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/messages/MessageAuthorHeader.tsx
const AVATAR = {
	width: 22,
	height: 22,
	borderRadius: 6,
	display: "flex",
	alignItems: "center",
	justifyContent: "center",
	fontSize: 10,
	fontWeight: 600,
	flexShrink: 0
};
/** The avatar token: the author's symbol, else its first character. */
function avatarToken(author) {
	const symbol = author.symbol?.trim();
	if (symbol) return symbol;
	return author.name.trim().slice(0, 2) || "?";
}
function formatTime(iso, locale) {
	if (!iso) return "";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "";
	return d.toLocaleTimeString(locale, {
		hour: "2-digit",
		minute: "2-digit"
	});
}
function MessageAuthorHeader({ author, timestamp, isUser = false, locale }) {
	const time = formatTime(timestamp, locale);
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx("span", {
			"aria-hidden": true,
			"data-fi-author-avatar": "",
			style: {
				...AVATAR,
				background: isUser ? "var(--fi-author-user-bg, rgba(124,58,237,0.8))" : "var(--fi-author-agent-bg, var(--fi-accent, #34d399))",
				color: isUser ? "var(--fi-author-user-fg, #fff)" : "var(--fi-author-agent-fg, #0a0f1e)"
			},
			children: avatarToken(author)
		}),
		/* @__PURE__ */ jsx("span", {
			"data-fi-author-name": "",
			style: {
				fontSize: 13,
				fontWeight: 500,
				color: "#cbd5e1"
			},
			children: author.name
		}),
		author.engine && /* @__PURE__ */ jsx("span", {
			"data-fi-author-engine": "",
			style: {
				fontSize: 11,
				padding: "1px 6px",
				borderRadius: 9999,
				border: "1px solid rgba(255,255,255,0.12)",
				color: "#94a3b8"
			},
			children: author.engine
		}),
		time && /* @__PURE__ */ jsx("span", {
			style: {
				fontSize: 11,
				color: "#64748b",
				fontVariantNumeric: "tabular-nums"
			},
			children: time
		})
	] });
}
/**
* The header for a stored message. A message written BEFORE authorship was part
* of the contract carries none — it still gets attributed, from the side it sits
* on: the agent's identity for an assistant bubble, the human's for a user one.
* No bubble renders anonymous, ever.
*/
function defaultMessageHeader(message, agentAuthor, userAuthor, locale) {
	const isUser = message.role === "user";
	const author = message.author ?? (isUser ? userAuthor : agentAuthor);
	return /* @__PURE__ */ jsx(MessageAuthorHeader, {
		author,
		timestamp: message.timestamp,
		isUser,
		locale
	});
}
export { MessageAuthorHeader, defaultMessageHeader };

//# sourceMappingURL=MessageAuthorHeader.js.map