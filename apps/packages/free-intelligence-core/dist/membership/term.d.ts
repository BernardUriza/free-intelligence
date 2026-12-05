import { CalendarDate } from "../availability/types.js";
import { MembershipRecord, MembershipStatus, MembershipTerm } from "./types.js";
/** Same day of the month, clamped to the last day when the target month is shorter. */
export declare function addMonths(date: CalendarDate, months: number): CalendarDate;
/** Renewing before the current term ends chains the new one to the next day, so no paid day is lost. */
export declare function membershipTerm(months: number, today: CalendarDate, currentEnd?: CalendarDate | null): MembershipTerm;
/** Negative once `end` has passed. */
export declare function daysRemaining(end: CalendarDate, today: CalendarDate): number;
export declare function membershipStatus(membership: MembershipRecord, today: CalendarDate): MembershipStatus;
export declare function isRenewalNoticeDue(end: CalendarDate, today: CalendarDate, noticeDays: number): boolean;