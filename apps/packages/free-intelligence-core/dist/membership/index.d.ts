import { C as CalendarDate } from '../types-BThgyft4.js';

/** Inclusive on both ends: a member is covered on `start` and on `end`. */
interface MembershipTerm {
    start: CalendarDate;
    end: CalendarDate;
}
/** `cancelled` keeps coverage until `end`; `refunded` removes it at once. */
interface MembershipRecord extends MembershipTerm {
    cancelled: boolean;
    refunded: boolean;
}
type MembershipStatus = 'active' | 'upcoming' | 'cancelled' | 'expired' | 'refunded';

/** Same day of the month, clamped to the last day when the target month is shorter. */
declare function addMonths(date: CalendarDate, months: number): CalendarDate;
/** Renewing before the current term ends chains the new one to the next day, so no paid day is lost. */
declare function membershipTerm(months: number, today: CalendarDate, currentEnd?: CalendarDate | null): MembershipTerm;
/** Negative once `end` has passed. */
declare function daysRemaining(end: CalendarDate, today: CalendarDate): number;
declare function membershipStatus(membership: MembershipRecord, today: CalendarDate): MembershipStatus;
declare function isRenewalNoticeDue(end: CalendarDate, today: CalendarDate, noticeDays: number): boolean;

export { type MembershipRecord, type MembershipStatus, type MembershipTerm, addMonths, daysRemaining, isRenewalNoticeDue, membershipStatus, membershipTerm };
