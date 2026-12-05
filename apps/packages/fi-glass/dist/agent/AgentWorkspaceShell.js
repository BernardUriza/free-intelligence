"use client";
import { useCallback, useEffect, useId, useInsertionEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Menu } from "lucide-react";
import { FI_MOBILE_QUERY } from "../theme/breakpoints.js";
import { useMediaQuery } from "../shell/useMediaQuery.js";
import { useEdgeSwipe } from "../shell/useEdgeSwipe.js";
import { useDensityStyle } from "./densityStyle.js";
import { ensureStyleSheet } from "../style/ensureStyleSheet.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/agent/AgentWorkspaceShell.tsx
/**
* AgentWorkspaceShell — the viewport-locked agent-workspace PAGE primitive
* (FG-4, canary-driven upstream loop, captured by activist-os's FiGlassPrimary).
*
* FG-1/FG-2 gave AgentConversationSurface a `layout="contained"` mode so it can
* live inside a fixed-height cell. But every consumer still hand-rolled the page
* that wraps it: header + main grid + conversation column + artifact rail +
* footer, viewport-locked with no page overflow. This primitive composes that
* page from SLOTS — the next rung toward declarative AgentAppScreen templates.
*
* It is pure composition: the conversation is a slot (the app passes its own
* AgentConversationSurface), not constructed here. Material-agnostic and
* app-neutral — markers/classes only, no real aurora visual CSS yet.
*
* B3-FIGLASS-MOBILE-1: an optional left `sidebar` slot (e.g. a chat list) with an
* opt-in mobile drawer. Without `sidebar` the output is byte-identical to the
* original page primitive (activist-os unaffected). With `sidebar` + `responsive`,
* the sidebar is a static left column on desktop and an off-canvas drawer below
* `mobileQuery` — hamburger toggle, tap-overlay/Escape/selection close, body
* scroll lock, inert+aria-hidden when closed. The consumer closes the drawer on
* selection via the render-prop api (`{ close }`), so fi-glass never reaches into
* the consumer's DOM. Inline styles + one idempotent <style> tag → zero
* CSS-coupling, no consumer import.
*
* B3-FIGLASS-SWIPE-1: in drawer mode the panel also answers the native gesture —
* drag right from the left edge to pull it in, drag left to push it back out,
* following the finger and settling by distance or flick speed (`useEdgeSwipe`).
* A mostly-vertical move releases the gesture so lists keep scrolling. Opt out
* with `swipe={false}`.
*
* B3-FIGLASS-SEMANTIC-SHELL-1: the slot wrappers are DOM landmarks, not bare divs —
* `<header>`/`<main>`/`<aside>` (rail)/`<footer>` for the page column and a labelled
* `<nav>` for the sidebar. The `data-fi-slot` attributes and inline styles are
* preserved, so the change is visual-equivalent and consumers need no new CSS.
*/
const TOGGLE_STYLE_ID = "fi-aws-toggle-style";
function ensureToggleStyle() {
	ensureStyleSheet(TOGGLE_STYLE_ID, `
    .fi-aws-toggle {
      display: inline-flex; align-items: center; justify-content: center;
      width: 44px; height: 44px; min-width: 44px; min-height: 44px; border-radius: 10px;
      border: 1px solid rgba(255,255,255,0.14);
      background: rgba(10,14,22,0.55);
      backdrop-filter: blur(var(--glass-blur-compact, 8px));
      color: #e2e8f0; cursor: pointer; padding: 0;
      transition: background 0.15s ease, border-color 0.15s ease;
    }
    .fi-aws-toggle:hover { background: rgba(255,255,255,0.08); }
    .fi-aws-toggle:active { background: rgba(255,255,255,0.12); }
    .fi-aws-toggle:focus-visible {
      outline: 2px solid var(--fi-accent, #34d399); outline-offset: 2px;
    }
    /* The floating toggle has no header row of its own: the transcript reserves its height. */
    .fi-aws-drawer .fi-transcript-scroll {
      padding-top: calc(0.6rem + 44px + 0.5rem) !important;
    }
  `);
}
function AgentWorkspaceShell({ visual = "aurora", density = "comfortable", header, conversation, rail, footer, sidebar, responsive = false, mobileQuery = FI_MOBILE_QUERY, sidebarWidth = 280, toggleLabel = "Conversaciones", swipe = true, swipeEdgeSize = 24, className, style }) {
	useDensityStyle();
	const isMobile = useMediaQuery(mobileQuery);
	const [isOpen, setIsOpen] = useState(false);
	const panelId = useId();
	const rootRef = useRef(null);
	const panelRef = useRef(null);
	const toggleRef = useRef(null);
	const hasSidebar = sidebar != null;
	const drawerMode = hasSidebar && responsive && isMobile;
	const open = useCallback(() => setIsOpen(true), []);
	const close = useCallback(() => setIsOpen(false), []);
	const toggle = useCallback(() => setIsOpen((v) => !v), []);
	const dragProgress = useEdgeSwipe({
		enabled: drawerMode && swipe,
		isOpen,
		containerRef: rootRef,
		panelRef,
		onOpen: open,
		onClose: close,
		edgeSize: swipeEdgeSize,
		fallbackWidth: typeof sidebarWidth === "number" ? sidebarWidth : 280
	});
	const dragging = dragProgress !== null;
	if (!drawerMode && isOpen) setIsOpen(false);
	useEffect(() => {
		if (!drawerMode || !isOpen) return;
		const onKey = (e) => {
			if (e.key === "Escape") setIsOpen(false);
		};
		document.addEventListener("keydown", onKey);
		const prevOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.removeEventListener("keydown", onKey);
			document.body.style.overflow = prevOverflow;
		};
	}, [drawerMode, isOpen]);
	const wasOpenRef = useRef(false);
	useLayoutEffect(() => {
		if (!drawerMode) {
			wasOpenRef.current = false;
			return;
		}
		if (isOpen && !wasOpenRef.current) panelRef.current?.focus();
		else if (!isOpen && wasOpenRef.current) {
			const active = document.activeElement;
			if (!active || active === document.body || panelRef.current?.contains(active)) toggleRef.current?.focus();
		}
		wasOpenRef.current = isOpen;
	}, [drawerMode, isOpen]);
	useInsertionEffect(() => {
		if (drawerMode) ensureToggleStyle();
	}, [drawerMode]);
	const api = useMemo(() => ({
		isOpen,
		isMobile,
		open,
		close,
		toggle
	}), [
		isOpen,
		isMobile,
		open,
		close,
		toggle
	]);
	const sidebarNode = useMemo(() => typeof sidebar === "function" ? sidebar(api) : sidebar, [sidebar, api]);
	const rootStyle = {
		display: "flex",
		flexDirection: "column",
		height: "100dvh",
		minHeight: 0,
		overflow: "hidden",
		boxSizing: "border-box",
		paddingTop: "env(safe-area-inset-top, 0px)"
	};
	const mainStyle = {
		display: "grid",
		gridTemplateColumns: rail ? "minmax(0, 1fr) minmax(280px, 360px)" : "minmax(0, 1fr)",
		flex: "1 1 auto",
		minHeight: 0,
		overflow: "hidden"
	};
	const conversationStyle = {
		minHeight: 0,
		overflow: "hidden"
	};
	const railStyle = {
		minHeight: 0,
		overflowY: "auto"
	};
	const rootClassName = [
		"fi-agent-workspace",
		`fi-visual-${visual}`,
		`fi-density-${density}`,
		drawerMode ? "fi-aws-drawer" : null,
		className
	].filter(Boolean).join(" ");
	const content = /* @__PURE__ */ jsxs("div", {
		"data-fi-workspace": "agent",
		"data-fi-visual": visual,
		"data-fi-density": density,
		className: rootClassName,
		inert: drawerMode && isOpen ? true : void 0,
		style: hasSidebar ? {
			...rootStyle,
			flex: 1,
			minWidth: 0,
			height: "100%",
			...style
		} : {
			...rootStyle,
			...style
		},
		children: [
			header != null && /* @__PURE__ */ jsx("header", {
				"data-fi-slot": "header",
				children: header
			}),
			/* @__PURE__ */ jsxs("main", {
				"data-fi-slot": "main",
				style: mainStyle,
				children: [/* @__PURE__ */ jsx("div", {
					"data-fi-slot": "conversation",
					style: conversationStyle,
					children: conversation
				}), rail != null && /* @__PURE__ */ jsx("aside", {
					"data-fi-slot": "rail",
					style: railStyle,
					children: rail
				})]
			}),
			footer != null && /* @__PURE__ */ jsx("footer", {
				"data-fi-slot": "footer",
				children: footer
			})
		]
	});
	if (!hasSidebar) return content;
	const widthCss = typeof sidebarWidth === "number" ? `${sidebarWidth}px` : sidebarWidth;
	const drawerOffset = dragging ? (dragProgress - 1) * 100 : isOpen ? 0 : -100;
	const sidebarContainerStyle = drawerMode ? {
		position: "fixed",
		top: 0,
		left: 0,
		bottom: 0,
		zIndex: 50,
		width: `min(${widthCss}, 85vw)`,
		display: "flex",
		flexDirection: "column",
		transform: drawerOffset === 0 ? "translateX(0)" : `translateX(${drawerOffset}%)`,
		transition: dragging ? "none" : "transform 0.24s ease",
		willChange: "transform",
		touchAction: "pan-y",
		containerType: "inline-size",
		containerName: "fi-sidebar",
		background: "var(--fi-drawer-bg, rgb(10, 14, 22))",
		boxShadow: "var(--fi-drawer-shadow, 0 0 40px rgba(0, 0, 0, 0.55))",
		boxSizing: "border-box",
		paddingTop: "env(safe-area-inset-top, 0px)",
		paddingBottom: "env(safe-area-inset-bottom, 0px)",
		paddingLeft: "env(safe-area-inset-left, 0px)"
	} : {
		width: widthCss,
		flexShrink: 0,
		display: "flex",
		flexDirection: "column",
		containerType: "inline-size",
		containerName: "fi-sidebar",
		boxSizing: "border-box",
		paddingBottom: "env(safe-area-inset-bottom, 0px)",
		paddingLeft: "env(safe-area-inset-left, 0px)"
	};
	return /* @__PURE__ */ jsxs("div", {
		ref: rootRef,
		"data-fi-workspace": "agent-with-sidebar",
		"data-fi-drawer-dragging": dragging ? "" : void 0,
		style: {
			display: "flex",
			height: "100dvh",
			position: "relative",
			overflowX: "hidden"
		},
		children: [
			drawerMode ? /* @__PURE__ */ jsx("div", {
				ref: panelRef,
				id: panelId,
				"data-fi-slot": "sidebar",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": toggleLabel,
				tabIndex: -1,
				style: {
					...sidebarContainerStyle,
					outline: "none"
				},
				"aria-hidden": !isOpen,
				inert: !isOpen ? true : void 0,
				children: /* @__PURE__ */ jsx("nav", {
					"aria-label": toggleLabel,
					style: { display: "contents" },
					children: sidebarNode
				})
			}) : /* @__PURE__ */ jsx("nav", {
				"data-fi-slot": "sidebar",
				"aria-label": toggleLabel,
				style: sidebarContainerStyle,
				children: sidebarNode
			}),
			drawerMode && /* @__PURE__ */ jsx("div", {
				onClick: close,
				"aria-hidden": true,
				style: {
					position: "fixed",
					inset: 0,
					zIndex: 40,
					background: "rgba(0,0,0,0.5)",
					opacity: dragging ? dragProgress : isOpen ? 1 : 0,
					pointerEvents: isOpen && !dragging ? "auto" : "none",
					transition: dragging ? "none" : "opacity 0.24s ease"
				}
			}),
			drawerMode && /* @__PURE__ */ jsx("button", {
				ref: toggleRef,
				type: "button",
				className: "fi-aws-toggle",
				onClick: open,
				"aria-label": toggleLabel,
				"aria-expanded": isOpen,
				"aria-controls": panelId,
				inert: isOpen ? true : void 0,
				style: {
					position: "absolute",
					top: "calc(0.6rem + env(safe-area-inset-top, 0px))",
					left: "calc(0.6rem + env(safe-area-inset-left, 0px))",
					zIndex: 30,
					opacity: dragging ? 1 - dragProgress : isOpen ? 0 : 1,
					transition: dragging ? "none" : "opacity 0.24s ease"
				},
				children: /* @__PURE__ */ jsx(Menu, {
					size: 18,
					"aria-hidden": true
				})
			}),
			content
		]
	});
}
export { AgentWorkspaceShell };

//# sourceMappingURL=AgentWorkspaceShell.js.map