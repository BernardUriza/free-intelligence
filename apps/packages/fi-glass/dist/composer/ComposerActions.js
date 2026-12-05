"use client";
import { Plus } from "lucide-react";
import { ActionMenu } from "../menu/ActionMenu.js";
import { jsx } from "react/jsx-runtime";
// src/composer/ComposerActions.tsx
/**
* fi-glass · ComposerActions — the composer's "+" : one trigger for everything
* the user can ADD to a turn.
*
* It does not implement a menu. It renders aurity's menu (`ActionMenu`) — the
* framework's SSOT, portaled and opening upward — with a `+` trigger instead of
* aurity's `⋮`. og118 grew an `ImagePlus` button the day it gained vision, blind
* to the fact that the shell already had this exact affordance; the fix is not a
* second menu, it is consuming the first one.
*
* Attaching an image is contributed by the framework as an ACTION; the app
* appends its own (upload a document to the active project, …). A new capability
* lands in the menu instead of crowding the rail with another icon.
*/
function ComposerActions({ actions, disabled = false, label = "Añadir", className, iconClassName, menuClassName, itemClassName }) {
	return /* @__PURE__ */ jsx(ActionMenu, {
		actions,
		trigger: /* @__PURE__ */ jsx(Plus, {
			size: 18,
			"aria-hidden": true,
			className: iconClassName
		}),
		triggerLabel: label,
		triggerClassName: `fi-touch-target ${className ?? ""}`.trim(),
		triggerStyle: {
			display: "inline-flex",
			alignItems: "center",
			justifyContent: "center",
			background: "transparent",
			border: "none",
			cursor: disabled ? "default" : "pointer",
			opacity: disabled ? .5 : 1,
			padding: "0.375rem",
			color: "inherit"
		},
		disabled,
		menuClassName,
		itemClassName,
		triggerAttribute: "data-fi-composer-actions"
	});
}
export { ComposerActions };

//# sourceMappingURL=ComposerActions.js.map