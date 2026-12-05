"use client";
import { memo, useCallback, useState } from "react";
import { Check, Copy } from "lucide-react";
import { messageStyles } from "./styles.js";
import { FI_TOUCH_TARGET_CLASS, useTouchTargetStyle } from "../shell/touchTarget.js";
import { jsx } from "react/jsx-runtime";
// src/messages/CopyButton.tsx
/**
* fi-glass · CopyButton — copy-to-clipboard action with check feedback.
*
* Pure primitive: Clipboard API + lucide icons. No app dependencies.
*
* CONFIGURABILITY (fire test): an app restyles via className props, relabels via
* label props, handles failures via `onError`, or drops it entirely (just don't
* render it) — all without touching fi-glass. Defaults reproduce aurity's exact
* copy-button look and 2s reset.
*/
const CopyButton = memo(function CopyButton({ content, onError, className, idleClassName, activeClassName, iconClassName, copyLabel = "Copiar", copiedLabel = "Copiado", resetMs = 2e3 }) {
	const [copied, setCopied] = useState(false);
	useTouchTargetStyle();
	const { actions } = messageStyles;
	const base = className ?? actions.button.base;
	const idle = idleClassName ?? actions.button.idle;
	const active = activeClassName ?? actions.button.active;
	const icon = iconClassName ?? actions.icon;
	const handleCopy = useCallback(async () => {
		try {
			await navigator.clipboard.writeText(content);
			setCopied(true);
			setTimeout(() => setCopied(false), resetMs);
		} catch (err) {
			onError?.(err);
		}
	}, [
		content,
		onError,
		resetMs
	]);
	return /* @__PURE__ */ jsx("button", {
		onClick: handleCopy,
		className: `${FI_TOUCH_TARGET_CLASS} ${base} ${copied ? active : idle}`,
		title: copied ? copiedLabel : copyLabel,
		"aria-label": copied ? copiedLabel : `${copyLabel} mensaje`,
		children: copied ? /* @__PURE__ */ jsx(Check, { className: icon }) : /* @__PURE__ */ jsx(Copy, { className: icon })
	});
});
export { CopyButton };

//# sourceMappingURL=CopyButton.js.map