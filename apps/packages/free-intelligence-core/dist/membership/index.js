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
var MS_PER_DAY = 24 * 60 * 60 * 1e3;
function toUtc(date) {
  if (!isValidDate(date)) throw new RangeError(`Invalid calendar date: ${date}`);
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}
function addDays(date, days) {
  return new Date(toUtc(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}
function daysBetween(from, to) {
  return Math.round((toUtc(to) - toUtc(from)) / MS_PER_DAY);
}

// src/membership/term.ts
var toUtc2 = (date) => {
  if (!isValidDate(date)) throw new RangeError(`Invalid calendar date: ${date}`);
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
};
var fromUtc = (time) => new Date(time).toISOString().slice(0, 10);
function addMonths(date, months) {
  const from = new Date(toUtc2(date));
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
export {
  addMonths,
  daysRemaining,
  isRenewalNoticeDue,
  membershipStatus,
  membershipTerm
};
//# sourceMappingURL=index.js.map