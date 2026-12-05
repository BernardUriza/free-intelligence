"use client";
import { useId } from "react";
import { AlertCircle, Check, CheckCircle, Cpu, DatabaseZap, Download, HardDrive, Inbox, Keyboard, Library, Loader2, RefreshCw, Search, Sparkles, Trash2, X } from "lucide-react";
import { AdminAlert, AdminButton } from "../admin-kit/controls.js";
import { ModelSheet } from "./ModelSheet.js";
import { CATALOG_SIZE_OPTIONS, CATALOG_SOURCES, QUANT_INFO, SOURCE_INFO, formatBytes } from "./format.js";
import { ProviderLogo } from "./ProviderLogo.js";
import { useCatalogKeyboardNavigation } from "./useCatalogKeyboardNavigation.js";
import { useModelCatalog } from "./useModelCatalog.js";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// src/model-catalog/ModelCatalogDrawer.tsx
function ModelCatalogDrawer({ open, onClose, store, onModelsChanged, confirm, notify, removableSources = ["ollama"] }) {
	const titleId = useId();
	const catalog = useModelCatalog(store, {
		open,
		onModelsChanged,
		confirm,
		notify
	});
	const { selectedIndex, listRef, searchRef } = useCatalogKeyboardNavigation({
		open,
		models: catalog.displayedModels,
		installing: catalog.installing,
		onInstall: catalog.install
	});
	if (!open) return null;
	const tabs = [
		{
			key: "all",
			label: "Todos",
			icon: Library
		},
		{
			key: "installed",
			label: "Instalados",
			icon: CheckCircle,
			count: catalog.installedCount
		},
		{
			key: "gpt4all",
			label: "GPT4All"
		},
		{
			key: "huggingface",
			label: "HF"
		},
		{
			key: "ollama",
			label: "Ollama"
		}
	];
	const row = (model, extra) => /* @__PURE__ */ jsx(CatalogModelRow, {
		model,
		featured: extra.featured,
		selected: extra.selected,
		navigable: extra.index !== void 0,
		progress: catalog.installing[model.id],
		error: catalog.installErrors[model.id],
		removable: removableSources.includes(model.source),
		onInstall: () => void catalog.install(model),
		onRemove: () => void catalog.remove(model)
	}, model.id);
	return /* @__PURE__ */ jsxs(ModelSheet, {
		onDismiss: onClose,
		labelledBy: titleId,
		placement: "side",
		bodyRef: listRef,
		header: /* @__PURE__ */ jsxs(Fragment$1, { children: [
			/* @__PURE__ */ jsxs("div", {
				className: "fi-admin-head-row",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("h2", {
					id: titleId,
					className: "fi-mc-title",
					children: [/* @__PURE__ */ jsx(Library, {
						size: 22,
						"aria-hidden": "true"
					}), "Catálogo de modelos"]
				}), /* @__PURE__ */ jsx("p", {
					className: "fi-mc-subtitle",
					children: catalog.loading ? `Cargando... ${catalog.allModels.length} modelos` : `${catalog.allModels.length} modelos · ${catalog.installedCount} instalados`
				})] }), /* @__PURE__ */ jsx(AdminButton, {
					variant: "ghost",
					iconOnly: true,
					icon: X,
					"aria-label": "Cerrar",
					onClick: onClose
				})]
			}),
			/* @__PURE__ */ jsx(SourceStatusBar, { states: catalog.sourceStates }),
			/* @__PURE__ */ jsxs("div", {
				className: "fi-mc-toolbar",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-search",
						children: [/* @__PURE__ */ jsx(Search, {
							size: 16,
							"aria-hidden": "true"
						}), /* @__PURE__ */ jsx("input", {
							ref: searchRef,
							type: "search",
							className: "fi-mc-input",
							"aria-label": "Buscar modelos",
							placeholder: "Buscar modelos... (presiona /)",
							value: catalog.searchQuery,
							onChange: (e) => catalog.setSearchQuery(e.target.value)
						})]
					}),
					/* @__PURE__ */ jsx("select", {
						className: "fi-mc-input",
						"aria-label": "Tamaño máximo",
						value: catalog.maxSizeGb?.toString() ?? "",
						onChange: (e) => catalog.setMaxSizeGb(e.target.value ? Number(e.target.value) : void 0),
						children: CATALOG_SIZE_OPTIONS.map((opt) => /* @__PURE__ */ jsx("option", {
							value: opt.value,
							children: opt.label
						}, opt.value))
					}),
					/* @__PURE__ */ jsx(AdminButton, {
						iconOnly: true,
						icon: RefreshCw,
						loading: catalog.loading,
						disabled: catalog.loading,
						"aria-label": "Recargar catálogo",
						title: "Recargar catálogo",
						onClick: catalog.reload
					}),
					/* @__PURE__ */ jsx(AdminButton, {
						iconOnly: true,
						icon: DatabaseZap,
						loading: catalog.syncing,
						disabled: catalog.loading || catalog.syncing || catalog.installedCount === 0,
						"aria-label": "Sincronizar modelos instalados",
						title: "Sincronizar modelos instalados al registro",
						onClick: () => void catalog.syncInstalled()
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "fi-mc-tabs",
				role: "tablist",
				"aria-label": "Fuente",
				children: tabs.map((tab) => /* @__PURE__ */ jsxs(AdminButton, {
					role: "tab",
					"aria-selected": catalog.filter === tab.key,
					className: "fi-mc-tab",
					icon: tab.icon,
					onClick: () => catalog.setFilter(tab.key),
					children: [
						tab.icon ? null : /* @__PURE__ */ jsx(ProviderLogo, {
							provider: tab.key,
							size: 16
						}),
						tab.label,
						tab.count !== void 0 ? /* @__PURE__ */ jsx("span", {
							className: "fi-mc-count",
							children: tab.count
						}) : null
					]
				}, tab.key))
			})
		] }),
		footer: /* @__PURE__ */ jsxs("div", {
			className: "fi-mc-keys",
			children: [/* @__PURE__ */ jsxs("span", {
				className: "fi-mc-inline",
				children: [/* @__PURE__ */ jsx(Keyboard, {
					size: 14,
					"aria-hidden": "true"
				}), "↑↓ navegar · Enter instalar · Esc cerrar"]
			}), /* @__PURE__ */ jsx("span", { children: "/ para buscar" })]
		}),
		children: [
			catalog.loading && catalog.models.length === 0 ? /* @__PURE__ */ jsx("div", {
				className: "fi-mc-list",
				role: "status",
				"aria-label": "Cargando catálogo",
				children: Array.from({ length: 5 }, (_, i) => /* @__PURE__ */ jsx("div", { className: "fi-mc-skel" }, i))
			}) : null,
			catalog.allErrors && !catalog.loading ? /* @__PURE__ */ jsx(AdminAlert, {
				action: /* @__PURE__ */ jsx(AdminButton, {
					variant: "danger",
					onClick: catalog.reload,
					children: "Reintentar"
				}),
				children: "Error al cargar todas las fuentes"
			}) : null,
			catalog.featuredModels.length > 0 ? /* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsxs("h3", {
				className: "fi-mc-section-title",
				"data-tone": "featured",
				children: [/* @__PURE__ */ jsx(Sparkles, {
					size: 14,
					"aria-hidden": "true"
				}), "DESTACADOS"]
			}), /* @__PURE__ */ jsx("ul", {
				className: "fi-mc-list",
				children: catalog.featuredModels.map((m) => row(m, { featured: true }))
			})] }) : null,
			catalog.displayedModels.length > 0 ? /* @__PURE__ */ jsxs("section", { children: [catalog.filter === "all" && !catalog.searchQuery ? /* @__PURE__ */ jsxs("h3", {
				className: "fi-mc-section-title",
				children: [
					"TODOS LOS MODELOS (",
					catalog.displayedModels.length,
					")"
				]
			}) : null, /* @__PURE__ */ jsx("ul", {
				className: "fi-mc-list",
				children: catalog.displayedModels.map((m, index) => row(m, {
					index,
					selected: index === selectedIndex
				}))
			})] }) : null,
			!catalog.loading && catalog.allLoaded && catalog.models.length === 0 && !catalog.allErrors ? /* @__PURE__ */ jsxs("div", {
				className: "fi-mc-empty",
				children: [
					catalog.filter === "installed" ? /* @__PURE__ */ jsx(Inbox, {
						size: 44,
						"aria-hidden": "true"
					}) : /* @__PURE__ */ jsx(Search, {
						size: 44,
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ jsx("h3", { children: catalog.filter === "installed" ? "No hay modelos instalados" : "Sin resultados" }),
					/* @__PURE__ */ jsx("p", { children: catalog.filter === "installed" ? "Explora el catálogo para instalar modelos." : catalog.searchQuery ? `No hay modelos que coincidan con "${catalog.searchQuery}".` : "Intenta con otros filtros." })
				]
			}) : null
		]
	});
}
function SourceStatusBar({ states }) {
	return /* @__PURE__ */ jsx("div", {
		className: "fi-mc-sources",
		children: CATALOG_SOURCES.map((source) => {
			const state = states[source];
			return /* @__PURE__ */ jsxs("span", {
				className: "fi-mc-chip",
				"data-status": state.status,
				title: state.error,
				children: [
					state.status === "loading" ? /* @__PURE__ */ jsx(Loader2, {
						size: 14,
						className: "fi-admin-spin",
						"aria-hidden": "true"
					}) : null,
					state.status === "error" ? /* @__PURE__ */ jsx(AlertCircle, {
						size: 14,
						"aria-hidden": "true"
					}) : null,
					/* @__PURE__ */ jsx(ProviderLogo, {
						provider: source,
						size: 14
					}),
					SOURCE_INFO[source].label,
					state.status === "loading" ? /* @__PURE__ */ jsx("span", {
						className: "fi-mc-count",
						children: "Cargando..."
					}) : null,
					state.status === "loaded" ? /* @__PURE__ */ jsx("span", {
						className: "fi-mc-count",
						children: state.models.length
					}) : null,
					state.status === "error" ? /* @__PURE__ */ jsx("span", {
						className: "fi-mc-count",
						children: "Error"
					}) : null
				]
			}, source);
		})
	});
}
function CatalogModelRow({ model, progress, error, featured = false, selected = false, navigable = false, removable = false, onInstall, onRemove }) {
	const installing = progress !== void 0;
	const percent = Math.round(progress ?? 0);
	return /* @__PURE__ */ jsxs("li", {
		className: "fi-mc-row",
		"data-catalog-row": navigable ? "" : void 0,
		"data-featured": featured,
		"data-installed": model.is_installed,
		"data-selected": selected,
		"aria-label": model.name,
		children: [
			/* @__PURE__ */ jsx("span", {
				title: SOURCE_INFO[model.source]?.label,
				children: /* @__PURE__ */ jsx(ProviderLogo, {
					provider: model.source,
					size: 24
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "fi-mc-row-info",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-inline",
						style: { maxWidth: "100%" },
						children: [/* @__PURE__ */ jsx("span", {
							className: "fi-mc-row-name",
							children: model.name
						}), model.is_installed ? /* @__PURE__ */ jsxs("span", {
							className: "fi-mc-badge",
							"data-tone": "installed",
							children: [/* @__PURE__ */ jsx(Check, {
								size: 12,
								"aria-hidden": "true"
							}), "Instalado"]
						}) : featured ? /* @__PURE__ */ jsx("span", {
							className: "fi-mc-badge",
							"data-tone": "featured",
							children: "Popular"
						}) : null]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "fi-mc-row-meta",
						children: [
							/* @__PURE__ */ jsxs("span", {
								className: "fi-mc-inline",
								children: [/* @__PURE__ */ jsx(HardDrive, {
									size: 12,
									"aria-hidden": "true"
								}), formatBytes(model.size_bytes)]
							}),
							model.ram_required_gb ? /* @__PURE__ */ jsxs("span", {
								className: "fi-mc-inline",
								children: [
									/* @__PURE__ */ jsx(Cpu, {
										size: 12,
										"aria-hidden": "true"
									}),
									model.ram_required_gb.toFixed(1),
									" GB"
								]
							}) : null,
							/* @__PURE__ */ jsx("span", { children: QUANT_INFO[model.quantization]?.label ?? model.quantization }),
							model.parameters ? /* @__PURE__ */ jsx("span", { children: model.parameters }) : null
						]
					}),
					installing ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
						className: "fi-mc-meter",
						"data-tone": "catalog",
						role: "progressbar",
						"aria-label": `Descarga de ${model.name}`,
						"aria-valuemin": 0,
						"aria-valuemax": 100,
						"aria-valuenow": percent,
						children: /* @__PURE__ */ jsx("div", { style: { width: `${percent}%` } })
					}), /* @__PURE__ */ jsxs("span", {
						className: "fi-mc-small",
						children: [
							"Instalando... ",
							percent,
							"%"
						]
					})] }) : null,
					error ? /* @__PURE__ */ jsx("p", {
						className: "fi-mc-row-error",
						role: "alert",
						children: error
					}) : null
				]
			}),
			installing ? /* @__PURE__ */ jsx(Loader2, {
				size: 20,
				className: "fi-admin-spin",
				"aria-hidden": "true"
			}) : model.is_installed ? removable ? /* @__PURE__ */ jsx(AdminButton, {
				variant: "ghost",
				iconOnly: true,
				tone: "danger",
				icon: Trash2,
				"aria-label": `Eliminar ${model.name}`,
				title: "Eliminar",
				onClick: onRemove
			}) : null : /* @__PURE__ */ jsx(AdminButton, {
				variant: "primary",
				icon: Download,
				"aria-label": `Instalar ${model.name}`,
				onClick: onInstall,
				children: "Instalar"
			})
		]
	});
}
export { CatalogModelRow, ModelCatalogDrawer };

//# sourceMappingURL=ModelCatalogDrawer.js.map