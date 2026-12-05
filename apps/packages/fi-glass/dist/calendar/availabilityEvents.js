import { hoursForDate, toCalendarDate } from "@free-intelligence/core/availability";
// src/calendar/availabilityEvents.ts
const eventClass = (kind) => [`fi-calendar-event--${kind}`];
const wholeDay = (kind, date, reason) => ({
	id: `${kind}-${date}`,
	start: date,
	allDay: true,
	display: "background",
	classNames: eventClass(kind),
	extendedProps: {
		kind,
		reason
	}
});
const block = (kind, date, index, hours, title) => ({
	id: `${kind}-${date}-${index}`,
	title,
	start: `${date}T${hours.start}:00`,
	end: `${date}T${hours.end}:00`,
	classNames: eventClass(kind),
	extendedProps: { kind }
});
function closedDayEvent({ date, reason }) {
	return wholeDay("closed", date, reason);
}
function availabilityEvents({ weeklySchedule, overrides }, { from, days, availableLabel = "Disponible", overrideLabel = "Horario especial" }) {
	return Array.from({ length: days }, (_, offset) => {
		const date = toCalendarDate(new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset));
		const day = hoursForDate({
			weeklySchedule,
			overrides
		}, date);
		if (day.source === "override") {
			if (day.closed) return [closedDayEvent(day.overrides.find((override) => override.fullDayClosed) ?? day.overrides[0] ?? { date })];
			return day.hours.map((hours, index) => block("override", date, index, hours, day.overrides[index]?.reason || overrideLabel));
		}
		if (day.closed) return [wholeDay("day-off", date)];
		return day.slots.map((slot, index) => block("available", date, index, slot, slot.label || availableLabel));
	}).flat();
}
function businessHours(weeklySchedule) {
	return weeklySchedule.map(({ day, start, end }) => ({
		daysOfWeek: [day],
		startTime: start,
		endTime: end
	}));
}
export { availabilityEvents, businessHours, closedDayEvent };

//# sourceMappingURL=availabilityEvents.js.map