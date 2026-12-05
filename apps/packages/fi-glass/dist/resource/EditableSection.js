"use client";
import { FI_EDITABLE_ACTIONS_CLASS, FI_EDITABLE_CLASS, FI_EDITABLE_ERROR_CLASS, useResourceStyle } from "./resourceStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/resource/EditableSection.tsx
function EditableSection({ editing, view, children, onSubmit, submitSlot, cancelSlot, error, className }) {
	useResourceStyle();
	const cls = className ? `${FI_EDITABLE_CLASS} ${className}` : FI_EDITABLE_CLASS;
	if (!editing) return /* @__PURE__ */ jsx("div", {
		className: cls,
		children: view
	});
	return /* @__PURE__ */ jsxs("form", {
		className: cls,
		onSubmit,
		children: [
			children,
			error ? /* @__PURE__ */ jsx("p", {
				className: FI_EDITABLE_ERROR_CLASS,
				children: error
			}) : null,
			submitSlot || cancelSlot ? /* @__PURE__ */ jsxs("div", {
				className: FI_EDITABLE_ACTIONS_CLASS,
				children: [submitSlot, cancelSlot]
			}) : null
		]
	});
}
export { EditableSection };

//# sourceMappingURL=EditableSection.js.map