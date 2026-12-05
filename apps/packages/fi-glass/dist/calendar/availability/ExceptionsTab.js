"use client";
import { useState } from "react";
import { COMMON_EXCEPTION_REASONS, DEFAULT_WORK_END, DEFAULT_WORK_START, calendarDateIn, toCalendarDate } from "@free-intelligence/core/availability";
import { Action, Chip, EmptyState, ErrorNote, Switch, TabHeading, TimeRange } from "./controls.js";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// src/calendar/availability/ExceptionsTab.tsx
const DATE_LABEL = new Intl.DateTimeFormat("es-MX", {
	weekday: "short",
	year: "numeric",
	month: "short",
	day: "numeric"
});
const formatDate = (date) => DATE_LABEL.format(/* @__PURE__ */ new Date(`${date}T12:00:00`));
const upcomingFirst = (today) => (a, b) => Number(a.date < today) - Number(b.date < today) || a.date.localeCompare(b.date);
function OverrideCard({ override, isPast, form, disabled }) {
	const { date, fullDayClosed, reason = "" } = override;
	const isLocked = disabled || isPast;
	const update = (changes) => form.updateOverride(date, changes);
	const error = form.errors.find((e) => e.date === date);
	const label = formatDate(date);
	return /* @__PURE__ */ jsxs("li", {
		className: "fi-availability-card",
		"data-past": isPast || void 0,
		"data-invalid": Boolean(error) || void 0,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "fi-availability-row",
				children: [/* @__PURE__ */ jsx("span", {
					className: "fi-availability-day-name",
					children: isPast ? `${label} (pasado)` : label
				}), /* @__PURE__ */ jsx(Action, {
					tone: "danger",
					"aria-label": `Eliminar excepción del ${label}`,
					onClick: () => form.removeOverride(date),
					disabled,
					children: "Quitar"
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "fi-availability-row",
				children: [/* @__PURE__ */ jsx("span", {
					className: "fi-availability-hint",
					children: "Día completo libre"
				}), /* @__PURE__ */ jsx(Switch, {
					checked: fullDayClosed,
					label: `${label}: día completo libre`,
					onChange: (closed) => update({
						fullDayClosed: closed,
						start: closed ? void 0 : DEFAULT_WORK_START,
						end: closed ? void 0 : DEFAULT_WORK_END
					}),
					disabled: isLocked
				})]
			}),
			!fullDayClosed && /* @__PURE__ */ jsx(TimeRange, {
				label,
				start: override.start ?? "",
				end: override.end ?? "",
				onChange: update,
				disabled: isLocked
			}),
			/* @__PURE__ */ jsx("div", {
				className: "fi-availability-chips",
				children: COMMON_EXCEPTION_REASONS.map((common) => /* @__PURE__ */ jsx(Chip, {
					selected: reason === common,
					onSelect: () => update({ reason: common }),
					disabled: isLocked,
					children: common
				}, common))
			}),
			/* @__PURE__ */ jsxs("label", {
				className: "fi-availability-labeled",
				children: ["Motivo (opcional)", /* @__PURE__ */ jsx("input", {
					type: "text",
					className: "fi-availability-field",
					value: reason,
					onChange: (e) => update({ reason: e.target.value }),
					disabled: isLocked
				})]
			}),
			error && /* @__PURE__ */ jsx(ErrorNote, { children: error.message })
		]
	});
}
function ExceptionsTab({ form, disabled, zone }) {
	const [newDate, setNewDate] = useState("");
	const today = zone ? calendarDateIn(zone) : toCalendarDate(/* @__PURE__ */ new Date());
	const isTaken = form.overrides.some(({ date }) => date === newDate);
	const addException = () => {
		form.addOverride({
			date: newDate,
			fullDayClosed: true,
			reason: ""
		});
		setNewDate("");
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(TabHeading, {
			title: "Excepciones",
			children: "Fechas en las que el horario cambia: vacaciones, festivos, eventos."
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "fi-availability-row",
			children: [/* @__PURE__ */ jsx("input", {
				type: "date",
				className: "fi-availability-field",
				"aria-label": "Fecha de la excepción",
				min: today,
				value: newDate,
				onChange: (e) => setNewDate(e.target.value),
				disabled
			}), /* @__PURE__ */ jsx(Action, {
				tone: "primary",
				onClick: addException,
				disabled: disabled || !newDate || isTaken,
				children: "Agregar excepción"
			})]
		}),
		isTaken && /* @__PURE__ */ jsx(ErrorNote, { children: "Ya existe una excepción para esta fecha" }),
		form.overrides.length === 0 && /* @__PURE__ */ jsx(EmptyState, {
			title: "No hay excepciones.",
			children: "El horario semanal aplica sin cambios."
		}),
		/* @__PURE__ */ jsx("ul", {
			className: "fi-availability-list",
			children: form.overrides.toSorted(upcomingFirst(today)).map((override) => /* @__PURE__ */ jsx(OverrideCard, {
				override,
				isPast: override.date < today,
				form,
				disabled
			}, override.date))
		})
	] });
}
export { ExceptionsTab };

//# sourceMappingURL=ExceptionsTab.js.map