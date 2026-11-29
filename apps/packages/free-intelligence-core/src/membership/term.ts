import { isValidDate } from '../availability/time';
import type { CalendarDate } from '../availability/types';
import type { MembershipRecord, MembershipStatus, MembershipTerm } from './types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toUtc(date: CalendarDate): number {
  if (!isValidDate(date)) throw new RangeError(`Invalid calendar date: ${date}`);
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

const fromUtc = (time: number): CalendarDate => new Date(time).toISOString().slice(0, 10);

const addDays = (date: CalendarDate, days: number): CalendarDate => fromUtc(toUtc(date) + days * MS_PER_DAY);

/** Same day of the month, clamped to the last day when the target month is shorter. */
export function addMonths(date: CalendarDate, months: number): CalendarDate {
  const from = new Date(toUtc(date));
  const total = from.getUTCFullYear() * 12 + from.getUTCMonth() + months;
  const year = Math.floor(total / 12);
  const month = total - year * 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return fromUtc(Date.UTC(year, month, Math.min(from.getUTCDate(), lastDay)));
}

/** Renewing before the current term ends chains the new one to the next day, so no paid day is lost. */
export function membershipTerm(months: number, today: CalendarDate, currentEnd?: CalendarDate | null): MembershipTerm {
  const start = currentEnd && currentEnd >= today ? addDays(currentEnd, 1) : today;
  return { start, end: addDays(addMonths(start, months), -1) };
}

/** Negative once `end` has passed. */
export function daysRemaining(end: CalendarDate, today: CalendarDate): number {
  return Math.round((toUtc(end) - toUtc(today)) / MS_PER_DAY);
}

export function membershipStatus(membership: MembershipRecord, today: CalendarDate): MembershipStatus {
  if (membership.refunded) return 'refunded';
  if (membership.end < today) return 'expired';
  if (membership.cancelled) return 'cancelled';
  return membership.start > today ? 'upcoming' : 'active';
}

export function isRenewalNoticeDue(end: CalendarDate, today: CalendarDate, noticeDays: number): boolean {
  const days = daysRemaining(end, today);
  return days >= 0 && days <= noticeDays;
}
