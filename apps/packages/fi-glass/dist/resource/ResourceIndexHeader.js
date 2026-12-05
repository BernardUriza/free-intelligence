"use client";
import { FI_INDEX_HEADER_CLASS, FI_INDEX_TITLE_CLASS, useResourceStyle } from "./resourceStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/resource/ResourceIndexHeader.tsx
function ResourceIndexHeader({ title, sortSlot, actionSlot, className }) {
	useResourceStyle();
	return /* @__PURE__ */ jsxs("header", {
		className: className ? `${FI_INDEX_HEADER_CLASS} ${className}` : FI_INDEX_HEADER_CLASS,
		children: [typeof title === "string" ? /* @__PURE__ */ jsx("h1", {
			className: FI_INDEX_TITLE_CLASS,
			children: title
		}) : title, (sortSlot || actionSlot) && /* @__PURE__ */ jsxs("div", {
			className: "fi-resource-index-actions",
			children: [sortSlot, actionSlot]
		})]
	});
}
export { ResourceIndexHeader };

//# sourceMappingURL=ResourceIndexHeader.js.map