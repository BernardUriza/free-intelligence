import { complementIntervals, mergeIntervals, subtractInterval } from "./intervals.js";
import { MINUTES_PER_DAY, dayOfWeek, isEndAfterStart, isValidTime, timeToMinutes } from "./time.js";
// src/availability/day.ts
const CLOCK_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/;
const END_OF_DAY_PATTERN = /^24:00(?::00)?$/;
const WHOLE_DAY = {
	start: 0,
	end: MINUTES_PER_DAY
};
function clockToMinutes(time, role) {
	if (role === "end" && END_OF_DAY_PATTERN.test(time)) return MINUTES_PER_DAY;
	const match = CLOCK_PATTERN.exec(time);
	if (!match) throw new RangeError(`Invalid ${role} time: "${time}" (expected HH:mm)`);
	return Number(match[1]) * 60 + Number(match[2]);
}
function hoursForDate({ weeklySchedule, overrides }, date) {
	const dated = overrides.filter((override) => override.date === date);
	if (dated.length > 0) {
		const closed = dated.some((override) => override.fullDayClosed || !override.start || !override.end);
		return {
			date,
			source: "override",
			closed,
			hours: closed ? [] : dated.map(({ start, end }) => ({
				start,
				end
			})),
			overrides: dated,
			slots: []
		};
	}
	const weekday = dayOfWeek(date);
	const slots = weeklySchedule.filter((slot) => slot.day === weekday);
	const hours = slots.map(({ start, end }) => ({
		start,
		end
	}));
	return {
		date,
		source: "weekly",
		closed: slots.length === 0,
		hours,
		overrides: [],
		slots
	};
}
/** Turns a day's hours, plus what the previous day spilled over midnight, into canonical windows. */
function resolveDayWindows(hours, source = "weekly", spilloverFromPrev = []) {
	const windows = [];
	const spilloverNext = [];
	for (const entry of hours) {
		const start = clockToMinutes(entry.start, "start");
		const clockEnd = clockToMinutes(entry.end, "end");
		const end = clockEnd > start ? clockEnd : clockEnd + MINUTES_PER_DAY;
		windows.push({
			start,
			end: Math.min(end, MINUTES_PER_DAY),
			source
		});
		if (end > 1440) spilloverNext.push({
			start: 0,
			end: end - MINUTES_PER_DAY
		});
	}
	for (const { start, end } of spilloverFromPrev) {
		const clipped = {
			start: Math.max(start, 0),
			end: Math.min(end, MINUTES_PER_DAY)
		};
		if (clipped.end > clipped.start) windows.push({
			...clipped,
			source: "spillover"
		});
	}
	const merged = mergeIntervals(windows);
	return {
		windows: merged,
		nonWorking: complementIntervals(merged, WHOLE_DAY),
		spilloverNext,
		mergesApplied: merged.length !== windows.length,
		totalMinutes: merged.reduce((total, window) => total + window.end - window.start, 0)
	};
}
/** A closing override wins over a shift that spilled in from the night before; a weekday without slots does not. */
function resolveDay(schedule, date, spilloverFromPrev = []) {
	const { source, closed, hours } = hoursForDate(schedule, date);
	if (source === "override" && closed) return {
		date,
		windows: [],
		nonWorking: [WHOLE_DAY],
		spilloverNext: [],
		mergesApplied: false,
		totalMinutes: 0,
		fullDayOff: true
	};
	const resolved = resolveDayWindows(hours, source, spilloverFromPrev);
	return {
		date,
		...resolved,
		fullDayOff: resolved.windows.length === 0
	};
}
/** Takes the daily break out of the windows; a break without both valid ends changes nothing. */
function applyBreak(windows, { breakStart, breakEnd }) {
	if (!breakStart || !breakEnd || !isValidTime(breakStart) || !isValidTime(breakEnd)) return [...windows];
	if (!isEndAfterStart(breakStart, breakEnd)) return [...windows];
	return subtractInterval(windows, {
		start: timeToMinutes(breakStart),
		end: timeToMinutes(breakEnd)
	});
}
/** Whether anything can be booked from `today` on: some weekly hours, or a dated opening still ahead. */
function isSchedulable({ weeklySchedule, overrides }, today) {
	if (weeklySchedule.some((slot) => timeToMinutes(slot.end) > timeToMinutes(slot.start))) return true;
	return overrides.some((o) => o.date >= today && !o.fullDayClosed && Boolean(o.start) && Boolean(o.end));
}
export { applyBreak, hoursForDate, isSchedulable, resolveDay, resolveDayWindows };

//# sourceMappingURL=day.js.map