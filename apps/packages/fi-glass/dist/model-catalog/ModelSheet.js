"use client";
import { AdminSheet } from "../admin-kit/controls.js";
import { FI_MODEL_CATALOG_ROOT_CLASS, useModelCatalogStyle } from "./modelCatalogStyle.js";
import { jsx } from "react/jsx-runtime";
// src/model-catalog/ModelSheet.tsx
function ModelSheet(props) {
	useModelCatalogStyle();
	return /* @__PURE__ */ jsx(AdminSheet, {
		...props,
		className: FI_MODEL_CATALOG_ROOT_CLASS
	});
}
export { ModelSheet };

//# sourceMappingURL=ModelSheet.js.map