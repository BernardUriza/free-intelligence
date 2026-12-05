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
export interface UseMediaQueryOptions {
  ssrMatch?: boolean;
  useRaf?: boolean;
  cache?: boolean;
}
export declare function useMediaQuery(query: string, options?: UseMediaQueryOptions): boolean;
export interface Breakpoints {
  mobile: string;
  tablet: string;
  desktop: string;
}
export interface BreakpointMatches {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}
export declare function useBreakpoints(breakpoints: Breakpoints, options?: Pick<UseMediaQueryOptions, 'ssrMatch'>): BreakpointMatches;
export declare function clearMediaQueryCache(): void;