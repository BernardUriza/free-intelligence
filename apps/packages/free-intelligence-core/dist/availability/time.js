// src/availability/time.ts
const MINUTES_PER_DAY = 1440;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const twoDigits = (value) => String(value).padStart(2, "0");
function timeToMinutes(time) {
	const [hours, minutes] = time.split(":").map(Number);
	return hours * 60 + minutes;
}
function minutesToTime(minutes) {
	return `${twoDigits(Math.floor(minutes / 60) % 24)}:${twoDigits(minutes % 60)}`;
}
function isValidTime(time) {
	return TIME_PATTERN.test(time);
}
function isEndAfterStart(start, end) {
	return timeToMinutes(end) > timeToMinutes(start);
}
function isValidDate(date) {
	const match = DATE_PATTERN.exec(date);
	if (!match) return false;
	const [year, month, day] = match.slice(1).map(Number);
	const parsed = new Date(Date.UTC(year, month - 1, day));
	return parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}
/** Local calendar date; `toISOString` would roll to tomorrow in the evening west of Greenwich. */
function toCalendarDate(date) {
	return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}
/** The calendar date it is in a zone at an instant: what a schedule in that zone calls today. */
function calendarDateIn(zone, instant = /* @__PURE__ */ new Date()) {
	const part = {};
	const format = new Intl.DateTimeFormat("en-CA", {
		timeZone: zone,
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	});
	for (const { type, value } of format.formatToParts(instant)) part[type] = value;
	return `${part.year}-${part.month}-${part.day}`;
}
const MS_PER_DAY = 864e5;
function toUtc(date) {
	if (!isValidDate(date)) throw new RangeError(`Invalid calendar date: ${date}`);
	const [year, month, day] = date.split("-").map(Number);
	return Date.UTC(year, month - 1, day);
}
function addDays(date, days) {
	return new Date(toUtc(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}
/** Whole days from `from` to `to`; negative when `to` is earlier. */
function daysBetween(from, to) {
	return Math.round((toUtc(to) - toUtc(from)) / MS_PER_DAY);
}
/** As JavaScript counts it: 0 is Sunday. */
function dayOfWeek(date) {
	return new Date(toUtc(date)).getUTCDay();
}
export { MINUTES_PER_DAY, addDays, calendarDateIn, dayOfWeek, daysBetween, isEndAfterStart, isValidDate, isValidTime, minutesToTime, timeToMinutes, toCalendarDate };

//# sourceMappingURL=time.js.map