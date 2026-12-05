"use client";
import { useEffect, useId, useImperativeHandle, useRef } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/composer/AutoResizeTextarea.tsx
/**
* fi-glass · AutoResizeTextarea — textarea that grows with content up to maxRows.
* Extracted verbatim from aurity ChatUtilities on 2026-06-01 (Americio).
*
* Pure: React hooks + DOM measurement only. All styling arrives via className /
* wrapperClassName, so an app dresses it however it likes.
*/
/**
* Forwards its ref to the inner <textarea> (B3-FIGLASS-10) so an owner (e.g. the
* conversation surface) can manage focus through a TYPED handle instead of
* reaching into this component's internal DOM.
*/
function AutoResizeTextarea({ value, onChange, maxRows = 5, showCounter = false, maxLength, wrapperClassName = "", wrapperStyle, className = "", id, name, ref, ...props }) {
	const textareaRef = useRef(null);
	useImperativeHandle(ref, () => textareaRef.current);
	const generatedId = useId();
	const resolvedId = id ?? `fi-glass-composer-${generatedId}`;
	const resolvedName = name ?? resolvedId;
	useEffect(() => {
		if (!textareaRef.current) return;
		const textarea = textareaRef.current;
		textarea.rows = 1;
		textarea.style.height = "auto";
		const computed = window.getComputedStyle(textarea);
		const parsed = parseFloat(computed.lineHeight);
		const lineHeight = Number.isFinite(parsed) && parsed > 0 ? parsed : 20;
		const newRows = value === "" ? 1 : Math.max(1, Math.min(Math.ceil(textarea.scrollHeight / lineHeight), maxRows));
		textarea.rows = newRows;
		textarea.style.height = `${newRows * lineHeight}px`;
		textarea.style.overflowY = value === "" || newRows < maxRows ? "hidden" : "auto";
		textarea.style.width = "100%";
	}, [value, maxRows]);
	const charCount = typeof value === "string" ? value.length : 0;
	const isNearLimit = maxLength && charCount > maxLength * .9;
	const isOverLimit = maxLength && charCount > maxLength;
	return /* @__PURE__ */ jsxs("div", {
		className: `relative ${wrapperClassName}`,
		style: wrapperStyle,
		children: [/* @__PURE__ */ jsx("textarea", {
			ref: textareaRef,
			id: resolvedId,
			name: resolvedName,
			value,
			onChange,
			maxLength,
			className: `
          glass-chat-composer-input
          resize-none
          ${className}
        `,
			rows: 1,
			...props
		}), showCounter && maxLength && /* @__PURE__ */ jsxs("div", {
			className: isOverLimit ? "chat-char-counter-error" : isNearLimit ? "chat-char-counter-warning" : "chat-char-counter-ok",
			children: [
				charCount,
				"/",
				maxLength
			]
		})]
	});
}
export { AutoResizeTextarea };

//# sourceMappingURL=AutoResizeTextarea.js.map