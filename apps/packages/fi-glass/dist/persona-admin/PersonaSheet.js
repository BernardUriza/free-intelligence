"use client";
import { AdminSheet } from "../admin-kit/controls.js";
import { FI_PERSONA_ROOT_CLASS, usePersonaAdminStyle } from "./personaAdminStyle.js";
import { jsx } from "react/jsx-runtime";
// src/persona-admin/PersonaSheet.tsx
const row = (node) => /* @__PURE__ */ jsx("div", {
	className: "fi-admin-head-row",
	children: node
});
function PersonaSheet({ header, footer, ...rest }) {
	usePersonaAdminStyle();
	return /* @__PURE__ */ jsx(AdminSheet, {
		...rest,
		className: FI_PERSONA_ROOT_CLASS,
		header: row(header),
		footer: footer ? row(footer) : void 0
	});
}
export { PersonaSheet };

//# sourceMappingURL=PersonaSheet.js.map