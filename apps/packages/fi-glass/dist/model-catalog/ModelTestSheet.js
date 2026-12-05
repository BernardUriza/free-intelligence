"use client";
import { useId } from "react";
import { CheckCircle2, FlaskConical, Loader2, X, XCircle } from "lucide-react";
import { AdminAlert, AdminButton } from "../admin-kit/controls.js";
import { ModelSheet } from "./ModelSheet.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/model-catalog/ModelTestSheet.tsx
function ModelTestSheet({ model, running, stage, result, error, close }) {
	const titleId = useId();
	if (!model) return null;
	const failed = result ? !result.success : false;
	return /* @__PURE__ */ jsxs(ModelSheet, {
		onDismiss: close,
		labelledBy: titleId,
		header: /* @__PURE__ */ jsxs("div", {
			className: "fi-admin-head-row",
			children: [/* @__PURE__ */ jsxs("h2", {
				id: titleId,
				className: "fi-mc-title",
				children: [running ? /* @__PURE__ */ jsx(FlaskConical, {
					size: 20,
					"aria-hidden": "true"
				}) : failed || error ? /* @__PURE__ */ jsx(XCircle, {
					size: 20,
					"aria-hidden": "true"
				}) : /* @__PURE__ */ jsx(CheckCircle2, {
					size: 20,
					"aria-hidden": "true"
				}), failed || error ? `Error al probar ${model.id}` : `Prueba de ${model.id}`]
			}), /* @__PURE__ */ jsx(AdminButton, {
				variant: "ghost",
				iconOnly: true,
				icon: X,
				"aria-label": "Cerrar",
				onClick: close
			})]
		}),
		footer: /* @__PURE__ */ jsx("div", {
			className: "fi-admin-head-row",
			style: { justifyContent: "flex-end" },
			children: /* @__PURE__ */ jsx(AdminButton, {
				onClick: close,
				children: running ? "Cancelar" : "Cerrar"
			})
		}),
		children: [
			running && stage ? /* @__PURE__ */ jsxs("div", {
				className: "fi-mc-empty",
				role: "status",
				children: [
					/* @__PURE__ */ jsx(Loader2, {
						size: 32,
						className: "fi-admin-spin",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ jsx("h3", { children: stage.title }),
					/* @__PURE__ */ jsx("p", { children: stage.text })
				]
			}) : null,
			error ? /* @__PURE__ */ jsx(AdminAlert, { children: error }) : null,
			result ? /* @__PURE__ */ jsxs("div", {
				className: "fi-mc-stack",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "fi-mc-result",
					children: [/* @__PURE__ */ jsx("span", {
						className: "fi-mc-label",
						children: "Prompt"
					}), /* @__PURE__ */ jsx("p", { children: result.prompt })]
				}), /* @__PURE__ */ jsxs("div", {
					className: "fi-mc-result",
					"data-tone": result.success ? "success" : "error",
					children: [/* @__PURE__ */ jsx("span", {
						className: "fi-mc-label",
						children: result.success ? "Respuesta del modelo" : "Error"
					}), /* @__PURE__ */ jsx("p", { children: result.success ? result.response : result.error || "Error desconocido" })]
				})]
			}) : null
		]
	});
}
export { ModelTestSheet };

//# sourceMappingURL=ModelTestSheet.js.map