"use client";
import { FI_DETAIL_CLASS, FI_DETAIL_MAIN_CLASS, useResourceStyle } from "./resourceStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/resource/WorkspaceDetailLayout.tsx
function WorkspaceDetailLayout({ children, rail, railWidth, railLabel, className }) {
	useResourceStyle();
	const style = railWidth != null ? { ["--fi-resource-rail-width"]: typeof railWidth === "number" ? `${railWidth}px` : railWidth } : void 0;
	return /* @__PURE__ */ jsxs("div", {
		className: className ? `${FI_DETAIL_CLASS} ${className}` : FI_DETAIL_CLASS,
		style,
		children: [/* @__PURE__ */ jsx("div", {
			className: FI_DETAIL_MAIN_CLASS,
			children
		}), rail != null && /* @__PURE__ */ jsx("aside", {
			className: "fi-workspace-rail",
			"aria-label": railLabel,
			children: rail
		})]
	});
}
export { WorkspaceDetailLayout };

//# sourceMappingURL=WorkspaceDetailLayout.js.map