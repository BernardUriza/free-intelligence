"use client";
import { useId, useInsertionEffect, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { ensureTouchTargetStyle, withTouchTarget } from "../shell/touchTarget.js";
import { ensureDensityStyle } from "../agent/densityStyle.js";
import { ensureStyleSheet } from "../style/ensureStyleSheet.js";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// src/composer/ComposerFrame.tsx
const COMPOSER_FRAME_STYLE_ID = "fi-composer-frame-style";
const CSS = `
[data-fi-composer-slot="header"] {
  margin-bottom: var(--fi-space-2, 0.5rem);
}
[data-fi-composer-slot="footer"] {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--fi-space-2, 0.5rem);
}
[data-fi-composer-slot="footer-start"] {
  display: flex;
  align-items: center;
  gap: var(--fi-space-2, 0.5rem);
  min-width: 0;
  margin-right: auto;
}
/* A consumer's aboveComposer is usually a fragment of conditional banners, so it
 * is ALWAYS truthy and its wrapper mounts even with nothing inside — leaving a
 * ghost row of margin above the box. Collapse it when it renders empty. */
.fi-surface-above-composer:empty {
  display: none;
}
/* CONV-MOBILE-RECLAIM-1 — compact composer on narrow containers.
 *
 * Wide (desktop) is byte-identical: the rail toggle stays display:none and the
 * body/footer keep their stacked anatomy. At <=420px container width the frame
 * becomes ONE wrapping flex row — [toggle] [textarea] [mic] [send] — and the
 * footer-start rail (persona chip, call, attach) collapses behind the toggle,
 * expanding as its own full-width row under the input. Send stays the single
 * always-visible primary action; the textarea still grows to maxRows. */
.fi-composer-rail-toggle {
  display: none;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--fi-sidebar-item-action-color, #64748b);
  cursor: pointer;
  padding: 0;
  border-radius: 8px;
}
.fi-composer-rail-toggle[aria-expanded="true"] {
  color: var(--glass-chat-accent-text, #6ee7b7);
  background: rgba(255, 255, 255, 0.06);
}
@container fi-composer (max-width: 420px) {
  [data-fi-composer-frame] {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 0.375rem;
    padding: 0.25rem 0.3rem;
  }
  [data-fi-composer-slot="header"] {
    flex: 1 1 100%;
    order: -2;
    margin-bottom: 0;
  }
  [data-fi-composer-slot="footer"] {
    display: contents;
  }
  /* The body becomes the row's flexing member — a bare wrapper or the area slot,
     which og118 renders: excluding it left the row unfilled and send off the edge. */
  [data-fi-composer-frame] > :not([data-fi-composer-slot]),
  [data-fi-composer-frame] > [data-fi-composer-slot="area"] {
    flex: 1 1 0%;
    min-width: 0;
  }
  /* The viewport-gated touch sheet cannot see a narrow composer on a wide screen,
     where this toggle measured 18x18: the container grants the minimum instead. */
  .fi-composer-rail-toggle {
    display: inline-flex;
    order: -1;
    min-width: var(--fi-touch-target, 44px);
    min-height: var(--fi-touch-target, 44px);
  }
  [data-fi-composer-slot="footer-start"] {
    flex: 1 1 100%;
    order: 5;
    flex-wrap: wrap;
    margin-right: 0;
  }
  [data-fi-composer-frame][data-fi-rail="closed"] [data-fi-composer-slot="footer-start"] {
    display: none;
  }
  /* A control marked data-fi-rail-keep survives the collapse — the contract for
     "this is live and the user must keep reaching it" (e.g. the hang-up button
     of an ACTIVE voice call). The closed rail then stays rendered inline on the
     input row but shows ONLY the kept controls. */
  [data-fi-composer-frame][data-fi-rail="closed"] [data-fi-composer-slot="footer-start"]:has([data-fi-rail-keep]) {
    display: flex;
    flex: 0 0 auto;
    order: 0;
    margin-right: 0;
  }
  /* !important on purpose: slotted controls (e.g. ComposerActions' trigger)
     carry inline display styles that outrank any selector — and the collapse
     contract must win over a control's own presentation. */
  [data-fi-composer-frame][data-fi-rail="closed"] [data-fi-composer-slot="footer-start"]:has([data-fi-rail-keep]) > :not([data-fi-rail-keep]) {
    display: none !important;
  }
}
`;
/** Inject the idempotent composer-frame stylesheet (no-op on the server / if already present). */
function ensureComposerFrameStyle() {
	ensureDensityStyle();
	ensureTouchTargetStyle();
	ensureStyleSheet(COMPOSER_FRAME_STYLE_ID, CSS);
}
/** Ensure the composer-frame stylesheet is present for the lifetime of the component. */
function useComposerFrameStyle() {
	useInsertionEffect(() => {
		ensureComposerFrameStyle();
	}, []);
}
const filled = (slot) => slot != null && slot !== false;
function ComposerFrame({ children, header, footer, footerStart, className, style, headerClassName, footerClassName, footerStyle, footerStartClassName, railToggleLabel = "Más opciones" }) {
	useComposerFrameStyle();
	const [railOpen, setRailOpen] = useState(false);
	const railId = useId();
	const hasRail = filled(footerStart);
	return /* @__PURE__ */ jsxs("div", {
		className,
		style,
		"data-fi-composer-frame": "",
		"data-fi-rail": hasRail ? railOpen ? "open" : "closed" : void 0,
		children: [
			filled(header) && /* @__PURE__ */ jsx("div", {
				className: headerClassName,
				"data-fi-composer-slot": "header",
				children: header
			}),
			children,
			(filled(footer) || hasRail) && /* @__PURE__ */ jsxs("div", {
				className: footerClassName,
				style: footerStyle,
				"data-fi-composer-slot": "footer",
				children: [hasRail && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: withTouchTarget("fi-composer-rail-toggle"),
					"aria-label": railToggleLabel,
					"aria-expanded": railOpen,
					"aria-controls": railId,
					onClick: () => setRailOpen((v) => !v),
					children: /* @__PURE__ */ jsx(SlidersHorizontal, {
						size: 18,
						"aria-hidden": true
					})
				}), /* @__PURE__ */ jsx("div", {
					id: railId,
					className: footerStartClassName,
					"data-fi-composer-slot": "footer-start",
					children: footerStart
				})] }), footer]
			})
		]
	});
}
export { ComposerFrame, ensureComposerFrameStyle, useComposerFrameStyle };

//# sourceMappingURL=ComposerFrame.js.map