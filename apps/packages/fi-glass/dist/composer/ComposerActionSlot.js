"use client";
import { withTouchTarget } from "../shell/touchTarget.js";
import { useComposerActionStyle, withComposerAction } from "./composerActionStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/composer/ComposerActionSlot.tsx
function ComposerActionSlot({ variant = "secondary", icon, label, hideLabelWhenCompact = true, keepWhenRailCollapses = false, className, labelClassName, type = "button", ...rest }) {
	useComposerActionStyle();
	return /* @__PURE__ */ jsxs("button", {
		type,
		className: withTouchTarget(withComposerAction(variant, className)),
		...keepWhenRailCollapses ? { "data-fi-rail-keep": "" } : {},
		...rest,
		children: [icon, label != null && label !== false && /* @__PURE__ */ jsx("span", {
			className: labelClassName ? `fi-composer-action-label ${labelClassName}` : "fi-composer-action-label",
			...hideLabelWhenCompact ? { "data-fi-compact-hide": "" } : {},
			children: label
		})]
	});
}
export { ComposerActionSlot };

//# sourceMappingURL=ComposerActionSlot.js.map