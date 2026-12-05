"use client";
import { Brain, Loader2, Plus } from "lucide-react";
import { AdminAlert, AdminButton } from "../admin-kit/controls.js";
import { LLMModelCard } from "./LLMModelCard.js";
import { FI_MODEL_CATALOG_ROOT_CLASS, useModelCatalogStyle } from "./modelCatalogStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/model-catalog/LLMModelGrid.tsx
function LLMModelGrid({ models, loading, error, selectedId, onSelect, onEdit, onDeactivate, onToggleActive, onTest, onRetry, onCreateFirst, locale }) {
	useModelCatalogStyle();
	if (loading) return /* @__PURE__ */ jsxs("div", {
		className: `${FI_MODEL_CATALOG_ROOT_CLASS} fi-mc-empty`,
		role: "status",
		children: [/* @__PURE__ */ jsx(Loader2, {
			size: 40,
			className: "fi-admin-spin",
			"aria-hidden": "true"
		}), /* @__PURE__ */ jsx("p", { children: "Cargando modelos..." })]
	});
	if (error) return /* @__PURE__ */ jsx("div", {
		className: `${FI_MODEL_CATALOG_ROOT_CLASS} fi-mc-empty`,
		children: /* @__PURE__ */ jsx(AdminAlert, {
			action: /* @__PURE__ */ jsx(AdminButton, {
				variant: "danger",
				onClick: onRetry,
				children: "Reintentar"
			}),
			children: error
		})
	});
	if (models.length === 0) return /* @__PURE__ */ jsxs("div", {
		className: `${FI_MODEL_CATALOG_ROOT_CLASS} fi-mc-empty`,
		children: [
			/* @__PURE__ */ jsx(Brain, {
				size: 56,
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ jsx("h3", { children: "No hay modelos configurados" }),
			/* @__PURE__ */ jsx("p", { children: "Los modelos LLM definen qué servicios de IA están disponibles para asignar a las personas." }),
			onCreateFirst ? /* @__PURE__ */ jsx(AdminButton, {
				variant: "primary",
				icon: Plus,
				onClick: onCreateFirst,
				children: "Crear primer modelo"
			}) : null
		]
	});
	return /* @__PURE__ */ jsx("div", {
		className: `${FI_MODEL_CATALOG_ROOT_CLASS} fi-mc-grid`,
		children: models.map((model) => /* @__PURE__ */ jsx(LLMModelCard, {
			model,
			locale,
			selected: selectedId === model.id,
			onSelect: onSelect ? () => onSelect(model.id) : void 0,
			onEdit: () => onEdit(model),
			onDeactivate: () => onDeactivate(model),
			onToggleActive: () => onToggleActive(model),
			onTest: onTest ? () => onTest(model) : void 0
		}, model.id))
	});
}
export { LLMModelGrid };

//# sourceMappingURL=LLMModelGrid.js.map