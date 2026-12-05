// src/calendar/wallClock.ts
const HAS_OFFSET = /(Z|[+-]\d{2}:?\d{2})$/;
const formatters = /* @__PURE__ */ new Map();
function formatter(zone) {
	let found = formatters.get(zone);
	if (!found) {
		found = new Intl.DateTimeFormat("en-CA", {
			timeZone: zone,
			hourCycle: "h23",
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit"
		});
		formatters.set(zone, found);
	}
	return found;
}
/** What a clock on the wall shows in a zone at this instant: `2026-12-01T10:30:00`, with no offset. */
function wallClock(instant, zone) {
	const date = instant instanceof Date ? instant : new Date(instant);
	if (Number.isNaN(date.getTime())) throw new RangeError(`Not an instant: ${String(instant)}`);
	const part = {};
	for (const { type, value } of formatter(zone).formatToParts(date)) part[type] = value;
	return `${part.year}-${part.month}-${part.day}T${part.hour}:${part.minute}:${part.second}`;
}
const WALL_READING = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/;
function readingAsUtc(wall) {
	if (wall instanceof Date) return wall.getTime();
	const match = WALL_READING.exec(wall);
	if (!match) throw new RangeError(`Not a wall-clock reading: ${wall}`);
	const [, year = "", month = "", day = "", hour = "", minute = "", second = "0"] = match;
	return Date.UTC(+year, +month - 1, +day, +hour, +minute, +second);
}
/** The instant a zone's clock shows as `wall`: the inverse of `wallClock`, for every date a zoned FiCalendar hands back. */
function fromWallClock(wall, zone) {
	const target = readingAsUtc(wall);
	let instant = target;
	for (let pass = 0; pass < 2; pass += 1) instant = target - (Date.parse(`${wallClock(instant, zone)}Z`) - instant);
	return new Date(instant);
}
function onTheWall(time, zone) {
	if (time instanceof Date || typeof time === "number") return wallClock(time, zone);
	if (typeof time === "string" && HAS_OFFSET.test(time)) return wallClock(time, zone);
	return time;
}
/** An `eventDataTransform` that places every event, from any source, by the hour the zone's clock shows; it runs after the caller's own. */
function inZone(zone, own) {
	return (input) => {
		const result = own ? own(input) : input;
		if (result === false) return false;
		const event = result ?? input;
		const placed = {
			...event,
			start: onTheWall(event.start, zone),
			end: onTheWall(event.end, zone)
		};
		return event.date === void 0 ? placed : {
			...placed,
			date: onTheWall(event.date, zone)
		};
	};
}
export { fromWallClock, inZone, wallClock };

//# sourceMappingURL=wallClock.js.map