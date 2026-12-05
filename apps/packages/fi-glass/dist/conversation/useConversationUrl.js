"use client";
import { useEffect, useEffectEvent, useRef } from "react";
// src/conversation/useConversationUrl.ts
const DEFAULT_CONVERSATION_PATH_PREFIX = "/c/";
/** The conversation id a path names (`/c/<id>` or `/c/<id>/`), or `null` for any other path. */
function readConversationIdFromPath(pathname, prefix = "/c/") {
	if (!pathname.startsWith(prefix)) return null;
	const id = decodeURIComponent(pathname.slice(prefix.length).replace(/\/+$/, ""));
	return id && !id.includes("/") ? id : null;
}
/** The id the current address names — call it once, before the library mounts. */
function readConversationIdFromLocation(prefix = "/c/") {
	if (typeof window === "undefined") return null;
	return readConversationIdFromPath(window.location.pathname, prefix);
}
function useConversationUrl({ activeId, conversations, onNavigate, prefix = "/c/", rootPath = "/" }) {
	const navigate = useEffectEvent(onNavigate);
	const shownId = useRef(void 0);
	const shownForActive = useRef(null);
	const target = activeId !== null && conversations.some((c) => c.id === activeId) ? activeId : null;
	useEffect(() => {
		if (typeof window === "undefined") return;
		const here = readConversationIdFromPath(window.location.pathname, prefix);
		const previous = shownId.current;
		const previousActive = shownForActive.current;
		shownId.current = target;
		shownForActive.current = activeId;
		if (here === target) return;
		if (target === null && here !== null && previous === void 0) return;
		const path = target === null ? rootPath : `${prefix}${encodeURIComponent(target)}`;
		if (previous === void 0 || previous === null && previousActive === activeId) window.history.replaceState(window.history.state, "", path);
		else window.history.pushState(window.history.state, "", path);
	}, [
		target,
		activeId,
		prefix,
		rootPath
	]);
	useEffect(() => {
		if (typeof window === "undefined") return;
		const onPop = () => {
			const id = readConversationIdFromPath(window.location.pathname, prefix);
			shownId.current = id;
			navigate(id);
		};
		window.addEventListener("popstate", onPop);
		return () => window.removeEventListener("popstate", onPop);
	}, [prefix]);
}
export { DEFAULT_CONVERSATION_PATH_PREFIX, readConversationIdFromLocation, readConversationIdFromPath, useConversationUrl };

//# sourceMappingURL=useConversationUrl.js.map