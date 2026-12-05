import { applyBreak, resolveDay } from "./day.js";
import { DEFAULT_RULES } from "./defaults.js";
import { intervalsOverlap } from "./intervals.js";
import { addDays, daysBetween } from "./time.js";
// src/availability/slots.ts
const EPOCH = "1970-01-01";
const MINUTES_PER_DAY = 1440;
const SHORTEST_SLOT = 5;
function toLocalMinutes(date, minuteOfDay = 0) {
	return daysBetween(EPOCH, date) * MINUTES_PER_DAY + minuteOfDay;
}
function fromLocalMinutes(localMinutes) {
	const days = Math.floor(localMinutes / MINUTES_PER_DAY);
	return {
		date: addDays(EPOCH, days),
		minute: localMinutes - days * MINUTES_PER_DAY
	};
}
function slotDuration(rules) {
	return Math.max(SHORTEST_SLOT, Math.trunc(rules.minSlotDuration ?? DEFAULT_RULES.minSlotDuration));
}
function slotBuffer(rules) {
	return Math.max(0, Math.trunc(rules.bufferBetweenAppointments ?? 0));
}
/** `null` when the rules set no hourly limit. */
function hourlyCapacity(rules) {
	const { maxPatientsPerHour } = rules;
	return maxPatientsPerHour === void 0 || maxPatientsPerHour === null ? null : Math.max(1, Math.trunc(maxPatientsPerHour));
}
const hourOf = (localMinutes) => Math.floor(localMinutes / 60);
/**
* Every slot the schedule offers in the range: one per duration plus buffer inside each working window,
* minus what starts before `notBefore`, what comes within the buffer of an appointment, what overlaps
* busy time, and what starts in an hour that already holds its limit of appointments.
*/
function generateSlots(availability, query) {
	const { rules } = availability;
	const { from, to, appointments = [], busy = [], notBefore = -1e400 } = query;
	const duration = slotDuration(rules);
	const buffer = slotBuffer(rules);
	const capacity = hourlyCapacity(rules);
	const bookedPerHour = /* @__PURE__ */ new Map();
	for (const { start } of appointments) bookedPerHour.set(hourOf(start), (bookedPerHour.get(hourOf(start)) ?? 0) + 1);
	const guarded = appointments.map(({ start, end }) => ({
		start: start - buffer,
		end: end + buffer
	}));
	const slots = [];
	let spillover = resolveDay(availability, addDays(from, -1)).spilloverNext;
	for (let date = from; date <= to; date = addDays(date, 1)) {
		const day = resolveDay(availability, date, spillover);
		const midnight = toLocalMinutes(date);
		for (const window of applyBreak(day.windows, rules)) for (let start = window.start; start + duration <= window.end; start += duration + buffer) {
			const local = {
				start: midnight + start,
				end: midnight + start + duration
			};
			if (local.start < notBefore) continue;
			if (guarded.some((taken) => intervalsOverlap(local, taken))) continue;
			if (busy.some((taken) => intervalsOverlap(local, taken))) continue;
			if (capacity !== null && (bookedPerHour.get(hourOf(local.start)) ?? 0) >= capacity) continue;
			slots.push({
				date,
				start,
				end: start + duration
			});
		}
		spillover = day.spilloverNext;
	}
	return slots;
}
export { fromLocalMinutes, generateSlots, hourlyCapacity, slotBuffer, slotDuration, toLocalMinutes };

//# sourceMappingURL=slots.js.map