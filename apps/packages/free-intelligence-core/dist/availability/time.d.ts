import { CalendarDate, TimeOfDay } from "./types.js";
export declare const MINUTES_PER_DAY: number;
export declare function timeToMinutes(time: TimeOfDay): number;
export declare function minutesToTime(minutes: number): TimeOfDay;
export declare function isValidTime(time: string): boolean;
export declare function isEndAfterStart(start: TimeOfDay, end: TimeOfDay): boolean;
export declare function isValidDate(date: string): boolean;
/** Local calendar date; `toISOString` would roll to tomorrow in the evening west of Greenwich. */
export declare function toCalendarDate(date: Date): CalendarDate;
/** The calendar date it is in a zone at an instant: what a schedule in that zone calls today. */
export declare function calendarDateIn(zone: string, instant?: Date): CalendarDate;
export declare function addDays(date: CalendarDate, days: number): CalendarDate;
/** Whole days from `from` to `to`; negative when `to` is earlier. */
export declare function daysBetween(from: CalendarDate, to: CalendarDate): number;
/** As JavaScript counts it: 0 is Sunday. */
export declare function dayOfWeek(date: CalendarDate): number;