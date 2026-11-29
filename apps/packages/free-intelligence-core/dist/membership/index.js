// src/availability/time.ts
var MINUTES_PER_DAY = 24 * 60;
var DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
function isValidDate(date) {
  const match = DATE_PATTERN.exec(date);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

// src/membership/term.ts
var MS_PER_DAY = 24 * 60 * 60 * 1e3;
function toUtc(date) {
  if (!isValidDate(date)) throw new RangeError(`Invalid calendar date: ${date}`);
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}
var fromUtc = (time) => new Date(time).toISOString().slice(0, 10);
var addDays = (date, days) => fromUtc(toUtc(date) + days * MS_PER_DAY);
function addMonths(date, months) {
  const from = new Date(toUtc(date));
  const total = from.getUTCFullYear() * 12 + from.getUTCMonth() + months;
  const year = Math.floor(total / 12);
  const month = total - year * 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return fromUtc(Date.UTC(year, month, Math.min(from.getUTCDate(), lastDay)));
}
function membershipTerm(months, today, currentEnd) {
  const start = currentEnd && currentEnd >= today ? addDays(currentEnd, 1) : today;
  return { start, end: addDays(addMonths(start, months), -1) };
}
function daysRemaining(end, today) {
  return Math.round((toUtc(end) - toUtc(today)) / MS_PER_DAY);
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
export {
  addMonths,
  daysRemaining,
  isRenewalNoticeDue,
  membershipStatus,
  membershipTerm
};
//# sourceMappingURL=index.js.map