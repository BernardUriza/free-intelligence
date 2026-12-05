"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useTouchTargetStyle, withTouchTarget } from "../shell/touchTarget.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/messages/CollapsibleText.tsx
/**
* fi-glass · CollapsibleText — ChatGPT-style disclosure clamp for long content.
*
* Long content is clamped to `maxHeight` with a CSS mask-image gradient fading
* out the last `fadeHeight` pixels (the text itself fades — no overlay), plus a
* "show more / show less" toggle wired as a WAI-ARIA disclosure
* (aria-expanded + aria-controls). Reverse-engineered from chatgpt.com's
* collapsed user messages (max-height 264px = 11 lines × 24px leading,
* mask-image linear-gradient over the final 48px).
*
* Measurement is content-driven: a ResizeObserver compares scrollHeight against
* the clamp, so the toggle only renders when the content actually overflows.
* SSR-safe — the first paint renders unclamped and clamps on mount.
*/
const OVERFLOW_TOLERANCE_PX = 16;
function CollapsibleText({ children, maxHeight = 264, fadeHeight = 48, showMoreLabel = "Mostrar más", showLessLabel = "Mostrar menos", className, toggleClassName }) {
	useTouchTargetStyle();
	const contentId = useId();
	const contentRef = useRef(null);
	const [expanded, setExpanded] = useState(false);
	const [overflowing, setOverflowing] = useState(false);
	useEffect(() => {
		const el = contentRef.current;
		if (!el) return;
		const measure = () => setOverflowing(el.scrollHeight > maxHeight + OVERFLOW_TOLERANCE_PX);
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	}, [maxHeight]);
	const clamped = overflowing && !expanded;
	const mask = `linear-gradient(rgb(0,0,0) calc(100% - ${fadeHeight}px), transparent)`;
	return /* @__PURE__ */ jsxs("div", {
		className,
		children: [/* @__PURE__ */ jsx("div", {
			id: contentId,
			ref: contentRef,
			style: clamped ? {
				maxHeight,
				overflow: "hidden",
				maskImage: mask,
				WebkitMaskImage: mask
			} : void 0,
			children
		}), overflowing && /* @__PURE__ */ jsx("button", {
			type: "button",
			"aria-expanded": expanded,
			"aria-controls": contentId,
			onClick: () => setExpanded((e) => !e),
			className: withTouchTarget(toggleClassName),
			style: toggleClassName ? void 0 : {
				marginTop: "0.25rem",
				padding: 0,
				border: "none",
				background: "transparent",
				color: "#94a3b8",
				fontSize: "0.8rem",
				cursor: "pointer",
				textDecoration: "underline",
				textUnderlineOffset: 2
			},
			children: expanded ? showLessLabel : showMoreLabel
		})]
	});
}
export { CollapsibleText };

//# sourceMappingURL=CollapsibleText.js.map