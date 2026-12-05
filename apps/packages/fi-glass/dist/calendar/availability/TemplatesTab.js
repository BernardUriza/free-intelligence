"use client";
import { useState } from "react";
import { AVAILABILITY_TEMPLATES } from "@free-intelligence/core/availability";
import { Action, TabHeading } from "./controls.js";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// src/calendar/availability/TemplatesTab.tsx
function TemplatesTab({ form, disabled }) {
	const [pending, setPending] = useState(null);
	const hasSchedule = form.availability.weeklySchedule.length > 0;
	const choose = (template) => hasSchedule ? setPending(template) : form.applyWeek(template.weeklySchedule);
	const confirm = (template) => {
		form.applyWeek(template.weeklySchedule);
		setPending(null);
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(TabHeading, {
			title: "Plantillas",
			children: "Un horario semanal para empezar. Las excepciones y las reglas se conservan."
		}),
		pending && /* @__PURE__ */ jsxs("div", {
			className: "fi-availability-note",
			role: "alertdialog",
			"aria-label": "Reemplazar horario semanal",
			children: [/* @__PURE__ */ jsxs("p", { children: [
				"¿Reemplazar el horario semanal con «",
				pending.name,
				"»?"
			] }), /* @__PURE__ */ jsxs("div", {
				className: "fi-availability-row",
				children: [/* @__PURE__ */ jsx(Action, {
					onClick: () => setPending(null),
					children: "Cancelar"
				}), /* @__PURE__ */ jsx(Action, {
					tone: "primary",
					onClick: () => confirm(pending),
					children: "Sí, reemplazar"
				})]
			})]
		}),
		/* @__PURE__ */ jsx("ul", {
			className: "fi-availability-list",
			children: AVAILABILITY_TEMPLATES.map((template) => /* @__PURE__ */ jsx("li", {
				className: "fi-availability-card",
				children: /* @__PURE__ */ jsxs("div", {
					className: "fi-availability-row",
					children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
						className: "fi-availability-day-name",
						children: template.name
					}), /* @__PURE__ */ jsx("p", {
						className: "fi-availability-hint",
						children: template.description
					})] }), /* @__PURE__ */ jsx(Action, {
						"aria-label": `Aplicar ${template.name}`,
						onClick: () => choose(template),
						disabled: disabled || pending !== null,
						children: "Aplicar"
					})]
				})
			}, template.id))
		})
	] });
}
export { TemplatesTab };

//# sourceMappingURL=TemplatesTab.js.map