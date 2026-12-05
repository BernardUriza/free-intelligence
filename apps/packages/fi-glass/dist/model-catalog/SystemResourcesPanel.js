"use client";
import { Activity, Cpu, HardDrive, Loader2, RefreshCw, X, Zap } from "lucide-react";
import { AdminAlert, AdminButton } from "../admin-kit/controls.js";
import { formatTimeUntil, usageLevel } from "./format.js";
import { FI_MODEL_CATALOG_ROOT_CLASS, useModelCatalogStyle } from "./modelCatalogStyle.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/model-catalog/SystemResourcesPanel.tsx
function SystemResourcesPanel({ resources, running, loading, error, refresh, unload, unloading }) {
	useModelCatalogStyle();
	return /* @__PURE__ */ jsxs("section", {
		className: `${FI_MODEL_CATALOG_ROOT_CLASS} fi-mc-panel`,
		"aria-label": "Recursos del sistema",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "fi-mc-panel-head",
				children: [/* @__PURE__ */ jsxs("h3", {
					className: "fi-mc-title",
					children: [/* @__PURE__ */ jsx(Activity, {
						size: 20,
						"aria-hidden": "true"
					}), "Recursos del sistema"]
				}), /* @__PURE__ */ jsx(AdminButton, {
					variant: "ghost",
					icon: RefreshCw,
					loading,
					disabled: loading,
					onClick: () => void refresh(),
					children: "Actualizar"
				})]
			}),
			error ? /* @__PURE__ */ jsx(AdminAlert, { children: error }) : null,
			!resources ? loading ? /* @__PURE__ */ jsxs("p", {
				className: "fi-mc-inline fi-mc-muted",
				role: "status",
				children: [/* @__PURE__ */ jsx(Loader2, {
					size: 16,
					className: "fi-admin-spin",
					"aria-hidden": "true"
				}), "Cargando recursos..."]
			}) : null : /* @__PURE__ */ jsxs(Fragment, { children: [
				/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-row-between",
						children: [/* @__PURE__ */ jsxs("span", {
							className: "fi-mc-inline",
							children: [/* @__PURE__ */ jsx(HardDrive, {
								size: 16,
								"aria-hidden": "true",
								className: "fi-mc-muted"
							}), "Memoria RAM"]
						}), /* @__PURE__ */ jsxs("span", {
							className: "fi-mc-mono",
							children: [
								resources.memory.used_gb.toFixed(1),
								"GB / ",
								resources.memory.total_gb.toFixed(1),
								"GB"
							]
						})]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "fi-mc-meter",
						"data-level": usageLevel(resources.memory.percent_used),
						role: "meter",
						"aria-label": "Memoria RAM usada",
						"aria-valuemin": 0,
						"aria-valuemax": 100,
						"aria-valuenow": Math.round(resources.memory.percent_used),
						children: /* @__PURE__ */ jsx("div", { style: { width: `${Math.min(100, resources.memory.percent_used)}%` } })
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-row-between fi-mc-small",
						children: [/* @__PURE__ */ jsxs("span", { children: [resources.memory.available_gb.toFixed(1), "GB disponible"] }), /* @__PURE__ */ jsxs("span", { children: [resources.memory.percent_used.toFixed(0), "% usado"] })]
					})
				] }),
				/* @__PURE__ */ jsxs("div", {
					className: "fi-mc-row-between",
					style: { marginTop: "0.75rem" },
					children: [/* @__PURE__ */ jsxs("span", {
						className: "fi-mc-inline",
						children: [
							/* @__PURE__ */ jsx(Cpu, {
								size: 16,
								"aria-hidden": "true",
								className: "fi-mc-muted"
							}),
							"CPU: ",
							resources.cpu_percent.toFixed(0),
							"%",
							/* @__PURE__ */ jsxs("span", {
								className: "fi-mc-muted",
								children: [
									"(",
									resources.cpu_count,
									" cores)"
								]
							})
						]
					}), /* @__PURE__ */ jsx("span", {
						className: "fi-mc-muted",
						children: resources.platform
					})]
				}),
				running ? /* @__PURE__ */ jsxs("div", {
					className: "fi-mc-section",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-row-between",
						children: [/* @__PURE__ */ jsxs("span", {
							className: "fi-mc-inline",
							children: [/* @__PURE__ */ jsx(Zap, {
								size: 16,
								"aria-hidden": "true",
								className: "fi-mc-muted"
							}), "Modelos en memoria (Ollama)"]
						}), running.ollama_available ? /* @__PURE__ */ jsxs("span", {
							className: "fi-mc-inline fi-mc-small",
							children: [/* @__PURE__ */ jsx("span", {
								className: "fi-mc-dot",
								"aria-hidden": "true"
							}), "Ollama activo"]
						}) : /* @__PURE__ */ jsx("span", {
							className: "fi-mc-small",
							children: "Ollama no disponible"
						})]
					}), running.models.length === 0 ? /* @__PURE__ */ jsx("p", {
						className: "fi-mc-small",
						children: "Sin modelos cargados · RAM libre para cargar modelos"
					}) : /* @__PURE__ */ jsxs("ul", {
						className: "fi-mc-running",
						style: {
							listStyle: "none",
							padding: 0
						},
						children: [running.models.map((model) => /* @__PURE__ */ jsxs("li", {
							className: "fi-mc-running-item",
							children: [/* @__PURE__ */ jsxs("span", {
								className: "fi-mc-inline",
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "fi-mc-proc",
										"data-processor": model.processor,
										children: model.processor.toUpperCase()
									}),
									/* @__PURE__ */ jsx("span", {
										className: "fi-mc-mono",
										children: model.name
									}),
									/* @__PURE__ */ jsxs("span", {
										className: "fi-mc-small",
										children: [model.size_gb, "GB"]
									})
								]
							}), /* @__PURE__ */ jsxs("span", {
								className: "fi-mc-inline",
								children: [/* @__PURE__ */ jsx("span", {
									className: "fi-mc-small",
									children: formatTimeUntil(model.until)
								}), /* @__PURE__ */ jsx(AdminButton, {
									variant: "ghost",
									iconOnly: true,
									tone: "danger",
									icon: X,
									loading: unloading === model.name,
									disabled: unloading === model.name,
									"aria-label": `Descargar ${model.name} de memoria`,
									title: "Descargar de memoria",
									onClick: () => void unload(model.name)
								})]
							})]
						}, model.model_id)), /* @__PURE__ */ jsxs("li", {
							className: "fi-mc-small",
							children: [
								"Total en memoria: ",
								running.total_loaded_gb.toFixed(1),
								"GB"
							]
						})]
					})]
				}) : null
			] })
		]
	});
}
export { SystemResourcesPanel };

//# sourceMappingURL=SystemResourcesPanel.js.map