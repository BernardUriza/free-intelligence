import { DAYS_OF_WEEK, DEFAULT_WORK_END, DEFAULT_WORK_START } from "./defaults.js";
import { MINUTES_PER_DAY, minutesToTime, timeToMinutes } from "./time.js";
// src/availability/week.ts
const GAP_BEFORE_NEW_SLOT = 60;
const NEW_SLOT_LENGTH = 240;
const SHORTEST_NEW_SLOT = 30;
const LAST_MINUTE = MINUTES_PER_DAY - 1;
function groupByDay(weeklySchedule) {
	return Object.fromEntries(DAYS_OF_WEEK.map(({ value }) => {
		const slots = weeklySchedule.filter((slot) => slot.day === value).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
		return [value, {
			isWorking: slots.length > 0,
			slots
		}];
	}));
}
function availabilityFromWeek(week, overrides, rules) {
	return {
		version: 1,
		weeklySchedule: Object.values(week).flatMap((day) => day.isWorking ? day.slots : []),
		overrides,
		rules
	};
}
/** `null` when the day has no room left before midnight. */
function suggestNextSlot(day, existing) {
	const last = existing[existing.length - 1];
	if (!last) return {
		day,
		start: DEFAULT_WORK_START,
		end: DEFAULT_WORK_END
	};
	const start = timeToMinutes(last.end) + GAP_BEFORE_NEW_SLOT;
	const end = Math.min(start + NEW_SLOT_LENGTH, LAST_MINUTE);
	if (!(end - start >= SHORTEST_NEW_SLOT)) return null;
	return {
		day,
		start: minutesToTime(start),
		end: minutesToTime(end)
	};
}
function weeklyHours(availability) {
	return availability.weeklySchedule.reduce((total, slot) => total + timeToMinutes(slot.end) - timeToMinutes(slot.start), 0) / 60;
}
function workingDays(availability) {
	return [...new Set(availability.weeklySchedule.map((slot) => slot.day))].sort();
}
export { availabilityFromWeek, groupByDay, suggestNextSlot, weeklyHours, workingDays };

//# sourceMappingURL=week.js.map