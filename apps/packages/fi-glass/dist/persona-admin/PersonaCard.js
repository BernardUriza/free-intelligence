"use client";
import { Brain, Edit, Trash2 } from "lucide-react";
import { AdminButton } from "../admin-kit/controls.js";
import { FI_PERSONA_ROOT_CLASS, usePersonaAdminStyle } from "./personaAdminStyle.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/persona-admin/PersonaCard.tsx
function formatDate(iso, locale) {
	const date = new Date(iso);
	return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString(locale, {
		year: "numeric",
		month: "short",
		day: "numeric"
	});
}
function PersonaCard({ persona, selected = false, onSelect, onEdit, onDelete, accentColor, hiddenFields = [], locale = "es-MX" }) {
	usePersonaAdminStyle();
	const hidden = new Set(hiddenFields);
	const stats = persona.usage_stats;
	const style = accentColor ? {
		"--fi-persona-accent": accentColor,
		"--fi-admin-accent": accentColor
	} : void 0;
	const onKey = (e) => {
		if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
			e.preventDefault();
			onSelect?.();
		}
	};
	return /* @__PURE__ */ jsxs("article", {
		className: `${FI_PERSONA_ROOT_CLASS} fi-persona-card`,
		"data-selected": selected,
		style,
		tabIndex: 0,
		"aria-label": persona.name,
		onClick: onSelect,
		onKeyDown: onKey,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "fi-persona-card-head",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "fi-persona-card-id",
					children: [/* @__PURE__ */ jsx("span", {
						className: "fi-persona-card-icon",
						children: /* @__PURE__ */ jsx(Brain, {
							size: 22,
							"aria-hidden": "true"
						})
					}), /* @__PURE__ */ jsxs("div", {
						style: { minWidth: 0 },
						children: [/* @__PURE__ */ jsx("h3", {
							className: "fi-persona-card-name",
							children: persona.name
						}), persona.version !== void 0 ? /* @__PURE__ */ jsxs("p", {
							className: "fi-persona-subtitle",
							children: ["v", persona.version]
						}) : null]
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "fi-persona-actions",
					children: [/* @__PURE__ */ jsx(AdminButton, {
						variant: "ghost",
						iconOnly: true,
						icon: Edit,
						"aria-label": "Editar persona",
						onClick: (e) => {
							e.stopPropagation();
							onEdit();
						}
					}), onDelete ? /* @__PURE__ */ jsx(AdminButton, {
						variant: "ghost",
						iconOnly: true,
						icon: Trash2,
						"aria-label": "Eliminar persona",
						title: "Eliminar persona",
						onClick: (e) => {
							e.stopPropagation();
							onDelete();
						}
					}) : null]
				})]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "fi-persona-card-desc",
				children: persona.description
			}),
			/* @__PURE__ */ jsxs("dl", {
				className: "fi-persona-card-stats",
				style: { margin: 0 },
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "fi-persona-mini",
						children: [/* @__PURE__ */ jsx("dt", { children: "Modelo" }), /* @__PURE__ */ jsx("dd", {
							title: persona.model,
							children: persona.model
						})]
					}),
					hidden.has("voice") ? null : /* @__PURE__ */ jsxs("div", {
						className: "fi-persona-mini",
						children: [/* @__PURE__ */ jsx("dt", { children: "Voz" }), /* @__PURE__ */ jsx("dd", { children: persona.voice || "N/A" })]
					}),
					hidden.has("temperature") ? null : /* @__PURE__ */ jsxs("div", {
						className: "fi-persona-mini",
						children: [/* @__PURE__ */ jsx("dt", { children: "Temperature" }), /* @__PURE__ */ jsx("dd", { children: persona.temperature.toFixed(2) })]
					}),
					hidden.has("max_tokens") ? null : /* @__PURE__ */ jsxs("div", {
						className: "fi-persona-mini",
						children: [/* @__PURE__ */ jsx("dt", { children: "Max tokens" }), /* @__PURE__ */ jsx("dd", { children: persona.max_tokens.toLocaleString(locale) })]
					})
				]
			}),
			stats || persona.last_updated ? /* @__PURE__ */ jsxs("div", {
				className: "fi-persona-card-foot",
				children: [stats ? /* @__PURE__ */ jsxs(Fragment, { children: [
					/* @__PURE__ */ jsxs("div", {
						className: "fi-persona-row",
						children: [/* @__PURE__ */ jsx("span", { children: "Invocaciones" }), /* @__PURE__ */ jsx("b", { children: stats.total_invocations.toLocaleString(locale) })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "fi-persona-row",
						children: [/* @__PURE__ */ jsx("span", { children: "Latencia promedio" }), /* @__PURE__ */ jsx("b", { children: stats.avg_latency_ms > 0 ? `${stats.avg_latency_ms.toFixed(0)}ms` : "N/A" })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "fi-persona-row",
						children: [/* @__PURE__ */ jsx("span", { children: "Costo promedio" }), /* @__PURE__ */ jsx("b", { children: stats.avg_cost_usd > 0 ? `$${stats.avg_cost_usd.toFixed(4)}` : "N/A" })]
					})
				] }) : null, persona.last_updated ? /* @__PURE__ */ jsxs("span", { children: [
					"Actualizado: ",
					formatDate(persona.last_updated, locale),
					persona.updated_by ? ` por ${persona.updated_by}` : ""
				] }) : null]
			}) : null
		]
	});
}
export { PersonaCard };

//# sourceMappingURL=PersonaCard.js.map