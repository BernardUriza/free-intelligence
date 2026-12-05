"use client";
import { DAYS_OF_WEEK, findGaps, suggestNextSlot } from "@free-intelligence/core/availability";
import { Action, EmptyState, Switch, TabHeading, TimeRange } from "./controls.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/calendar/availability/WeeklyTab.tsx
function DayRow({ day, schedule, errors, form, disabled }) {
	const { isWorking, slots } = schedule;
	return /* @__PURE__ */ jsxs("li", {
		className: "fi-availability-day",
		"data-working": isWorking,
		"data-invalid": errors.length > 0 || void 0,
		children: [/* @__PURE__ */ jsxs("div", {
			className: "fi-availability-row",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "fi-availability-day-name",
					children: day.label
				}),
				/* @__PURE__ */ jsx("span", {
					className: "fi-availability-hint",
					children: isWorking ? "Activo" : "Libre"
				}),
				/* @__PURE__ */ jsx(Switch, {
					checked: isWorking,
					label: `${day.label}: día de consulta`,
					onChange: (working) => form.setDayWorking(day.value, working),
					disabled
				})
			]
		}), isWorking && /* @__PURE__ */ jsxs("div", {
			className: "fi-availability-slots",
			children: [slots.map((slot, index) => /* @__PURE__ */ jsxs("div", {
				className: "fi-availability-row",
				children: [/* @__PURE__ */ jsx(TimeRange, {
					label: `${day.label}, horario ${index + 1}`,
					start: slot.start,
					end: slot.end,
					onChange: (changes) => form.updateSlot(day.value, index, changes),
					error: errors.find((error) => error.slotIndex === index)?.message,
					disabled
				}), slots.length > 1 && /* @__PURE__ */ jsx(Action, {
					tone: "danger",
					"aria-label": `Eliminar ${day.label}, horario ${index + 1}`,
					onClick: () => form.removeSlot(day.value, index),
					disabled,
					children: "Quitar"
				})]
			}, index)), /* @__PURE__ */ jsx(Action, {
				tone: "dashed",
				onClick: () => form.addSlot(day.value),
				disabled: disabled || !suggestNextSlot(day.value, slots),
				children: "Agregar horario"
			})]
		})]
	});
}
function WeeklyTab({ form, disabled }) {
	const gaps = findGaps(form.availability.weeklySchedule);
	const isEmpty = form.availability.weeklySchedule.length === 0;
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx(TabHeading, {
			title: "Horario semanal",
			children: "El horario que se repite cada semana. Un día puede tener varios bloques, por ejemplo mañana y tarde."
		}),
		isEmpty && /* @__PURE__ */ jsx(EmptyState, {
			title: "No hay días de consulta.",
			children: "Activa al menos un día."
		}),
		/* @__PURE__ */ jsx("ul", {
			className: "fi-availability-list",
			children: DAYS_OF_WEEK.map((day) => /* @__PURE__ */ jsx(DayRow, {
				day,
				schedule: form.week[day.value] ?? {
					isWorking: false,
					slots: []
				},
				errors: form.errors.filter((error) => error.day === day.value),
				form,
				disabled
			}, day.value))
		}),
		gaps.length > 0 && /* @__PURE__ */ jsxs("div", {
			className: "fi-availability-note",
			children: ["Espacios sin consulta entre horarios:", /* @__PURE__ */ jsx("ul", {
				className: "fi-availability-note-list",
				children: gaps.map(({ day, from, to }) => /* @__PURE__ */ jsx("li", { children: `${DAYS_OF_WEEK[day]?.label ?? day}: ${from} - ${to}` }, `${day}-${from}`))
			})]
		})
	] });
}
export { WeeklyTab };

//# sourceMappingURL=WeeklyTab.js.map