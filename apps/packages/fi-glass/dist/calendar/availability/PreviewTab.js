"use client";
import { useMemo, useState } from "react";
import { weeklyHours, workingDays } from "@free-intelligence/core/availability";
import { availabilityEvents } from "../availabilityEvents.js";
import { FiCalendar } from "../FiCalendar.js";
import { useCalendarNavigation } from "../useCalendarNavigation.js";
import { Action, TabHeading } from "./controls.js";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// src/calendar/availability/PreviewTab.tsx
const DAYS_SHOWN = 7;
const WEEK_TITLE = {
	left: "title",
	center: "",
	right: ""
};
const DAY_HEADER = {
	weekday: "short",
	day: "numeric"
};
const LEGEND = [
	{
		kind: "available",
		label: "Disponible"
	},
	{
		kind: "override",
		label: "Horario especial"
	},
	{
		kind: "closed",
		label: "Cerrado"
	},
	{
		kind: "day-off",
		label: "Día libre"
	}
];
function PreviewTab({ form, zone }) {
	const { availability } = form;
	const { calendarRef, navigation } = useCalendarNavigation();
	const [from, setFrom] = useState(() => /* @__PURE__ */ new Date());
	const dayCount = workingDays(availability).length;
	const events = useMemo(() => availabilityEvents(availability, {
		from,
		days: DAYS_SHOWN
	}), [availability, from]);
	const showWeek = ({ start }) => setFrom(zone ? new Date(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()) : start);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(TabHeading, {
			title: "Vista previa",
			children: `${weeklyHours(availability)} h por semana en ${dayCount} ${dayCount === 1 ? "día" : "días"}.`
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "fi-availability-row fi-availability-nav",
			children: [
				/* @__PURE__ */ jsx(Action, {
					onClick: navigation.goToPrev,
					children: "Anterior"
				}),
				/* @__PURE__ */ jsx(Action, {
					onClick: navigation.goToToday,
					children: "Hoy"
				}),
				/* @__PURE__ */ jsx(Action, {
					onClick: navigation.goToNext,
					children: "Siguiente"
				})
			]
		}),
		/* @__PURE__ */ jsx(FiCalendar, {
			ref: calendarRef,
			className: "fi-availability-preview",
			theme: "inherit",
			zone,
			events,
			datesSet: showWeek,
			headerToolbar: WEEK_TITLE,
			dayHeaderFormat: DAY_HEADER
		}),
		/* @__PURE__ */ jsx("ul", {
			className: "fi-availability-legend",
			children: LEGEND.map(({ kind, label }) => /* @__PURE__ */ jsx("li", {
				"data-kind": kind,
				children: label
			}, kind))
		})
	] });
}
export { PreviewTab };

//# sourceMappingURL=PreviewTab.js.map