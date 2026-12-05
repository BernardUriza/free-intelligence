/**
 * Tool classification + live-status helpers for the Steps audit trail.
 *
 * Pure and generic — a raw tool name like `mcp__brightdata__scrape_as_markdown`
 * or `Bash` → a visual category + a short display name + a live status. No app
 * deps, no icons (the icon set maps a category → a component separately).
 */
import { ToolCall } from "@free-intelligence/core";
export type ToolCategory = 'search' | 'scrape' | 'browser' | 'rag' | 'bash' | 'introspect' | 'generic';
/** Classify a raw tool name into a visual category (loose substring match, so a
 * rename like `scrape_as_markdown` → `scrape_markdown` still resolves). */
export declare function classifyTool(name: string): ToolCategory;
/** Strip the `mcp__<server>__` prefix for display (`scrape_as_markdown`). */
export declare function shortToolName(name: string): string;
export type ToolVisualStatus = 'active' | 'sent' | 'done' | 'error';
/** Index of the latest still-open (pending) tool — the one to highlight live. */
export declare function latestOpenToolIndex(steps: ToolCall[]): number;
/** Visual status for one step: only the latest open step reads "active". */
export declare function toolVisualStatus(step: ToolCall, index: number, latestOpenIndex: number, live: boolean): ToolVisualStatus;