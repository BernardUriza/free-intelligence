import { useSyncExternalStore } from "react";
// src/shell/useMediaQuery.ts
/**
* fi-glass · useMediaQuery — pure, tearing-free media-query subscription.
*
* Copied verbatim from aurity's `hooks/useMediaQuery.ts` (it had zero domain
* coupling — only React). The shell's responsive container consumes it so
* fi-glass never reaches back into the app for breakpoint state.
*
* - useSyncExternalStore for concurrent-safe reads
* - SSR-safe (configurable server snapshot)
* - global MediaQueryList cache shared across components
* - RAF-debounced notifications
* - legacy addListener/removeListener fallback
*/
const mqlCache = /* @__PURE__ */ new Map();
function getMql(query, useCache = true) {
	if (typeof window === "undefined" || !("matchMedia" in window)) return null;
	if (useCache) {
		const cached = mqlCache.get(query);
		if (cached) return cached;
	}
	const mql = window.matchMedia(query);
	if (useCache) mqlCache.set(query, mql);
	return mql;
}
function useMediaQuery(query, options) {
	const ssrMatch = options?.ssrMatch ?? false;
	const useRaf = options?.useRaf ?? true;
	const mql = getMql(query, options?.cache ?? true);
	const getSnapshot = () => mql ? mql.matches : ssrMatch;
	const getServerSnapshot = () => ssrMatch;
	const subscribe = (onStoreChange) => {
		if (!mql) return () => {};
		let rafId = 0;
		const handler = () => {
			if (!useRaf) {
				onStoreChange();
				return;
			}
			if (rafId) cancelAnimationFrame(rafId);
			rafId = requestAnimationFrame(() => onStoreChange());
		};
		const mqlAny = mql;
		if (typeof mqlAny.addEventListener === "function") mqlAny.addEventListener("change", handler);
		else if (typeof mqlAny.addListener === "function") mqlAny.addListener(handler);
		return () => {
			if (rafId) cancelAnimationFrame(rafId);
			if (typeof mqlAny.removeEventListener === "function") mqlAny.removeEventListener("change", handler);
			else if (typeof mqlAny.removeListener === "function") mqlAny.removeListener(handler);
		};
	};
	return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
function useBreakpoints(breakpoints, options) {
	return {
		isMobile: useMediaQuery(breakpoints.mobile, { ssrMatch: options?.ssrMatch }),
		isTablet: useMediaQuery(breakpoints.tablet, { ssrMatch: options?.ssrMatch }),
		isDesktop: useMediaQuery(breakpoints.desktop, { ssrMatch: options?.ssrMatch })
	};
}
function clearMediaQueryCache() {
	mqlCache.clear();
}
export { clearMediaQueryCache, useBreakpoints, useMediaQuery };

//# sourceMappingURL=useMediaQuery.js.map