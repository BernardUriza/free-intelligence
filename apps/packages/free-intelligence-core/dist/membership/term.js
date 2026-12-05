import { addDays, daysBetween, isValidDate } from "../availability/time.js";
// src/membership/term.ts
const toUtc = (date) => {
	if (!isValidDate(date)) throw new RangeError(`Invalid calendar date: ${date}`);
	const [year, month, day] = date.split("-").map(Number);
	return Date.UTC(year, month - 1, day);
};
const fromUtc = (time) => new Date(time).toISOString().slice(0, 10);
/** Same day of the month, clamped to the last day when the target month is shorter. */
function addMonths(date, months) {
	const from = new Date(toUtc(date));
	const total = from.getUTCFullYear() * 12 + from.getUTCMonth() + months;
	const year = Math.floor(total / 12);
	const month = total - year * 12;
	const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	return fromUtc(Date.UTC(year, month, Math.min(from.getUTCDate(), lastDay)));
}
/** Renewing before the current term ends chains the new one to the next day, so no paid day is lost. */
function membershipTerm(months, today, currentEnd) {
	const start = currentEnd && currentEnd >= today ? addDays(currentEnd, 1) : today;
	return {
		start,
		end: addDays(addMonths(start, months), -1)
	};
}
/** Negative once `end` has passed. */
function daysRemaining(end, today) {
	return daysBetween(today, end);
}
function membershipStatus(membership, today) {
	if (membership.refunded) return "refunded";
	if (membership.end < today) return "expired";
	if (membership.cancelled) return "cancelled";
	return membership.start > today ? "upcoming" : "active";
}
function isRenewalNoticeDue(end, today, noticeDays) {
	const days = daysRemaining(end, today);
	return days >= 0 && days <= noticeDays;
}
export { addMonths, daysRemaining, isRenewalNoticeDue, membershipStatus, membershipTerm };

//# sourceMappingURL=term.js.map