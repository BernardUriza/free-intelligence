"use client";
import { Edit, FlaskConical, Power, PowerOff, Trash2 } from "lucide-react";
import { AdminButton } from "../admin-kit/controls.js";
import { COST_TIER_INFO, PROVIDER_INFO, formatBytes, formatCount, formatDate, isLocalProvider } from "./format.js";
import { FI_MODEL_CATALOG_ROOT_CLASS, useModelCatalogStyle } from "./modelCatalogStyle.js";
import { ProviderLogo, ProviderLogoBox } from "./ProviderLogo.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/model-catalog/LLMModelCard.tsx
function LLMModelCard({ model, selected = false, onSelect, onEdit, onDeactivate, onToggleActive, onTest, locale = "es-MX" }) {
	useModelCatalogStyle();
	const providerLabel = PROVIDER_INFO[model.provider]?.label ?? model.provider;
	const cost = COST_TIER_INFO[model.cost_tier];
	const onKey = (e) => {
		if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
			e.preventDefault();
			onSelect?.();
		}
	};
	const act = (fn) => (e) => {
		e.stopPropagation();
		fn();
	};
	return /* @__PURE__ */ jsxs("article", {
		className: `${FI_MODEL_CATALOG_ROOT_CLASS} fi-mc-card`,
		"data-selected": selected,
		"data-active": model.is_active,
		tabIndex: 0,
		"aria-label": model.id,
		onClick: onSelect,
		onKeyDown: onKey,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "fi-mc-card-head",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "fi-mc-card-id",
					children: [/* @__PURE__ */ jsx(ProviderLogoBox, { provider: model.provider }), /* @__PURE__ */ jsxs("div", {
						style: { minWidth: 0 },
						children: [/* @__PURE__ */ jsxs("h3", {
							className: "fi-mc-card-name",
							children: [model.id, model.is_active ? null : /* @__PURE__ */ jsx("span", {
								className: "fi-mc-badge",
								children: "Inactivo"
							})]
						}), /* @__PURE__ */ jsx("p", {
							className: "fi-mc-small",
							style: { margin: 0 },
							children: providerLabel
						})]
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "fi-mc-actions",
					children: [
						/* @__PURE__ */ jsx(AdminButton, {
							variant: "ghost",
							iconOnly: true,
							tone: model.is_active ? "on" : "off",
							icon: model.is_active ? PowerOff : Power,
							"aria-label": model.is_active ? "Desactivar modelo" : "Activar modelo",
							title: model.is_active ? "Desactivar" : "Activar",
							onClick: act(onToggleActive)
						}),
						model.is_active && onTest ? /* @__PURE__ */ jsx(AdminButton, {
							variant: "ghost",
							iconOnly: true,
							tone: "secondary",
							icon: FlaskConical,
							"aria-label": "Probar modelo",
							title: "Probar modelo",
							onClick: act(onTest)
						}) : null,
						/* @__PURE__ */ jsx(AdminButton, {
							variant: "ghost",
							iconOnly: true,
							icon: Edit,
							"aria-label": "Editar modelo",
							onClick: act(onEdit)
						}),
						/* @__PURE__ */ jsx(AdminButton, {
							variant: "ghost",
							iconOnly: true,
							tone: "danger",
							icon: Trash2,
							"aria-label": "Eliminar modelo",
							onClick: act(onDeactivate)
						})
					]
				})]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "fi-mc-clamp1",
				children: model.label
			}),
			model.description ? /* @__PURE__ */ jsx("p", {
				className: "fi-mc-clamp2",
				children: model.description
			}) : null,
			/* @__PURE__ */ jsxs("dl", {
				className: "fi-mc-stats",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-mini",
						children: [/* @__PURE__ */ jsx("dt", { children: "Proveedor" }), /* @__PURE__ */ jsxs("dd", { children: [/* @__PURE__ */ jsx(ProviderLogo, {
							provider: model.provider,
							size: 14
						}), providerLabel] })]
					}),
					isLocalProvider(model.provider) ? /* @__PURE__ */ jsxs("div", {
						className: "fi-mc-mini",
						children: [/* @__PURE__ */ jsx("dt", { children: "RAM" }), /* @__PURE__ */ jsx("dd", { children: model.size_bytes ? formatBytes(model.size_bytes) : "—" })]
					}) : /* @__PURE__ */ jsxs("div", {
						className: "fi-mc-mini",
						children: [/* @__PURE__ */ jsx("dt", { children: "Costo" }), /* @__PURE__ */ jsx("dd", { children: cost ? `${cost.symbol} ${cost.label}` : model.cost_tier })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-mini",
						children: [/* @__PURE__ */ jsx("dt", { children: "Max Tokens" }), /* @__PURE__ */ jsx("dd", { children: formatCount(model.max_tokens) })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-mini",
						children: [/* @__PURE__ */ jsx("dt", { children: "Contexto" }), /* @__PURE__ */ jsx("dd", { children: formatCount(model.context_window) })]
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "fi-mc-card-foot",
				children: ["Actualizado: ", formatDate(model.updated_at, locale)]
			})
		]
	});
}
export { LLMModelCard };

//# sourceMappingURL=LLMModelCard.js.map