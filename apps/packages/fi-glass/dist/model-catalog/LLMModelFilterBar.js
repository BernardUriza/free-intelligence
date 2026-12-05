"use client";
import { useId } from "react";
import { Filter } from "lucide-react";
import { PROVIDER_INFO } from "./format.js";
import { FI_MODEL_CATALOG_ROOT_CLASS, useModelCatalogStyle } from "./modelCatalogStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/model-catalog/LLMModelFilterBar.tsx
function LLMModelFilterBar({ provider, onProviderChange, includeInactive, onIncludeInactiveChange }) {
	useModelCatalogStyle();
	const id = useId();
	return /* @__PURE__ */ jsxs("div", {
		className: `${FI_MODEL_CATALOG_ROOT_CLASS} fi-mc-filters`,
		children: [
			/* @__PURE__ */ jsxs("label", {
				className: "fi-mc-inline",
				htmlFor: id,
				children: [/* @__PURE__ */ jsx(Filter, {
					size: 16,
					"aria-hidden": "true",
					className: "fi-mc-muted"
				}), /* @__PURE__ */ jsx("span", {
					className: "fi-mc-label",
					children: "Proveedor"
				})]
			}),
			/* @__PURE__ */ jsxs("select", {
				id,
				className: "fi-mc-input",
				value: provider,
				onChange: (e) => onProviderChange(e.target.value),
				children: [/* @__PURE__ */ jsx("option", {
					value: "",
					children: "Todos los proveedores"
				}), Object.keys(PROVIDER_INFO).map((key) => /* @__PURE__ */ jsx("option", {
					value: key,
					children: PROVIDER_INFO[key].label
				}, key))]
			}),
			/* @__PURE__ */ jsxs("label", {
				className: "fi-mc-check",
				style: { marginLeft: "auto" },
				children: [/* @__PURE__ */ jsx("input", {
					type: "checkbox",
					checked: includeInactive,
					onChange: (e) => onIncludeInactiveChange(e.target.checked)
				}), "Mostrar inactivos"]
			})
		]
	});
}
export { LLMModelFilterBar };

//# sourceMappingURL=LLMModelFilterBar.js.map