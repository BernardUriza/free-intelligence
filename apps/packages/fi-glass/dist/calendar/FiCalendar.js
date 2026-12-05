"use client";
import { useMemo } from "react";
import esLocale from "@fullcalendar/core/locales/es";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import { CALENDAR_DEFAULTS, CALENDAR_HOURS } from "./presets.js";
import { inZone, wallClock } from "./wallClock.js";
import { jsx } from "react/jsx-runtime";
// src/calendar/FiCalendar.tsx
const PLUGINS = [
	timeGridPlugin,
	dayGridPlugin,
	interactionPlugin
];
const LOCALES = [esLocale];
function FiCalendar({ hours = "business", theme = "dark", zone, className, ref, ...options }) {
	const isClickable = Boolean(options.dateClick || options.selectable);
	const { eventDataTransform } = options;
	const zoned = useMemo(() => zone ? {
		timeZone: "UTC",
		now: () => wallClock(/* @__PURE__ */ new Date(), zone),
		eventDataTransform: inZone(zone, eventDataTransform)
	} : null, [zone, eventDataTransform]);
	return /* @__PURE__ */ jsx("div", {
		className: className ? `fi-calendar ${className}` : "fi-calendar",
		"data-theme": theme,
		"data-clickable": isClickable || void 0,
		children: /* @__PURE__ */ jsx(FullCalendar, {
			ref,
			plugins: PLUGINS,
			locales: LOCALES,
			...CALENDAR_DEFAULTS,
			...CALENDAR_HOURS[hours],
			...options,
			...zoned
		})
	});
}
export { FiCalendar };

//# sourceMappingURL=FiCalendar.js.map