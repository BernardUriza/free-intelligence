import { S as SchedulingRules, D as DoctorAvailability, A as AvailabilityTemplate, T as TimeOfDay, C as CalendarDate, W as WeeklySlot, a as AvailabilityError, b as WeekSchedule, c as DateOverride } from '../types-BThgyft4.js';
export { d as AvailabilityErrorType, e as DaySchedule } from '../types-BThgyft4.js';

declare const AVAILABILITY_VERSION = 1;
declare const DAYS_OF_WEEK: readonly [{
    readonly value: 0;
    readonly label: "Domingo";
    readonly short: "Dom";
    readonly abbr: "D";
}, {
    readonly value: 1;
    readonly label: "Lunes";
    readonly short: "Lun";
    readonly abbr: "L";
}, {
    readonly value: 2;
    readonly label: "Martes";
    readonly short: "Mar";
    readonly abbr: "M";
}, {
    readonly value: 3;
    readonly label: "Miércoles";
    readonly short: "Mié";
    readonly abbr: "X";
}, {
    readonly value: 4;
    readonly label: "Jueves";
    readonly short: "Jue";
    readonly abbr: "J";
}, {
    readonly value: 5;
    readonly label: "Viernes";
    readonly short: "Vie";
    readonly abbr: "V";
}, {
    readonly value: 6;
    readonly label: "Sábado";
    readonly short: "Sáb";
    readonly abbr: "S";
}];
declare const WEEKDAYS: readonly [1, 2, 3, 4, 5];
declare const WEEKEND: readonly [0, 6];
declare const DEFAULT_WORK_START = "09:00";
declare const DEFAULT_WORK_END = "18:00";
declare const DEFAULT_BREAK_START = "13:00";
declare const DEFAULT_BREAK_END = "14:00";
declare const SLOT_DURATION_CHOICES: readonly [15, 20, 30, 45, 60];
declare const DEFAULT_RULES: Readonly<SchedulingRules>;
declare const COMMON_EXCEPTION_REASONS: readonly ["Vacaciones", "Día festivo", "Conferencia", "Capacitación", "Cita personal", "Enfermedad", "Emergencia familiar"];
declare function emptyAvailability(): DoctorAvailability;
declare const AVAILABILITY_TEMPLATES: AvailabilityTemplate[];

declare const MINUTES_PER_DAY: number;
declare function timeToMinutes(time: TimeOfDay): number;
declare function minutesToTime(minutes: number): TimeOfDay;
declare function isValidTime(time: string): boolean;
declare function isEndAfterStart(start: TimeOfDay, end: TimeOfDay): boolean;
declare function isValidDate(date: string): boolean;
/** Local calendar date; `toISOString` would roll to tomorrow in the evening west of Greenwich. */
declare function toCalendarDate(date: Date): CalendarDate;
/** The calendar date it is in a zone at an instant: what a schedule in that zone calls today. */
declare function calendarDateIn(zone: string, instant?: Date): CalendarDate;
declare function addDays(date: CalendarDate, days: number): CalendarDate;
/** Whole days from `from` to `to`; negative when `to` is earlier. */
declare function daysBetween(from: CalendarDate, to: CalendarDate): number;
/** As JavaScript counts it: 0 is Sunday. */
declare function dayOfWeek(date: CalendarDate): number;

/** The zone a clinic keeps when it names none. */
declare const DEFAULT_CLINIC_ZONE = "America/Mexico_City";
/**
 * The clinic's IANA zone: the default when none is given, the value itself when it is a zone.
 *
 * @throws RangeError when `value` is not an IANA zone, so a typo in configuration fails loudly
 */
declare function clinicZone(value?: string | null): string;
/** How a calendar day reads: `long` "Martes, 15 de diciembre", `short` "Mar, 15 de dic de 2026", `plain` "15 de diciembre de 2026", `month` "Diciembre de 2026". */
type CalendarDateStyle = 'long' | 'short' | 'plain' | 'month';
/**
 * A calendar day in Mexican Spanish, capitalized. The day is a wall date, so no zone moves it.
 *
 * @param date `YYYY-MM-DD`
 * @param style see {@link CalendarDateStyle}
 */
declare function formatCalendarDate(date: CalendarDate, style: CalendarDateStyle): string;
/**
 * An instant as the clinic's clock reads it: "mar 15 de dic, 10:30 a.m.".
 *
 * @param instant an ISO string or a Date
 * @param zone the clinic's IANA zone, see {@link clinicZone}
 */
declare function formatClinicDateTime(instant: string | Date, zone: string): string;

declare function slotsOverlap(a: WeeklySlot, b: WeeklySlot): boolean;
declare function validateAvailability(availability: DoctorAvailability): AvailabilityError[];
declare function hasBlockingErrors(errors: AvailabilityError[]): boolean;
interface ScheduleGap {
    day: number;
    from: string;
    to: string;
}
declare function findGaps(slots: WeeklySlot[]): ScheduleGap[];

declare function groupByDay(weeklySchedule: WeeklySlot[]): WeekSchedule;
declare function availabilityFromWeek(week: WeekSchedule, overrides: DateOverride[], rules: SchedulingRules): DoctorAvailability;
/** `null` when the day has no room left before midnight. */
declare function suggestNextSlot(day: number, existing: WeeklySlot[]): WeeklySlot | null;
declare function weeklyHours(availability: DoctorAvailability): number;
declare function workingDays(availability: DoctorAvailability): number[];

/** Half-open `[start, end)` on any numeric axis: minutes of a day, minutes since an epoch, seconds. */
interface Interval {
    start: number;
    end: number;
}
declare function intervalsOverlap(a: Interval, b: Interval): boolean;
/** Sorted by start; intervals that overlap or touch become one and keep the earlier one's other fields. */
declare function mergeIntervals<T extends Interval>(intervals: readonly T[]): T[];
declare function subtractInterval<T extends Interval>(intervals: readonly T[], cut: Interval): T[];
/** What `bounds` has left once the intervals are taken out. */
declare function complementIntervals(intervals: readonly Interval[], bounds: Interval): Interval[];
/** The first existing interval the candidate overlaps, or `null` when it is free. */
declare function findConflict<T extends Interval>(existing: readonly T[], candidate: Interval): T | null;

type Schedule = Pick<DoctorAvailability, 'weeklySchedule' | 'overrides'>;
/** `end` may be `24:00`; an `end` at or before `start` runs past midnight into the next day. */
interface DayHours {
    start: TimeOfDay;
    end: TimeOfDay;
}
type DayWindowSource = 'override' | 'weekly' | 'spillover';
/** Minutes from that day's midnight. */
interface DayWindow extends Interval {
    source: DayWindowSource;
}
/** The hours that govern one date, before any merging: an override replaces the weekly pattern. */
interface DateHours {
    date: CalendarDate;
    source: 'override' | 'weekly';
    /** An override closed the day or left its hours blank, or the weekday has no slots. */
    closed: boolean;
    hours: DayHours[];
    overrides: DateOverride[];
    slots: WeeklySlot[];
}
interface DayWindows {
    /** Merged, sorted and clipped to the day. */
    windows: DayWindow[];
    nonWorking: Interval[];
    /** What runs past midnight, in minutes of the next day. */
    spilloverNext: Interval[];
    mergesApplied: boolean;
    totalMinutes: number;
}
interface DayResolution extends DayWindows {
    date: CalendarDate;
    fullDayOff: boolean;
}
declare function hoursForDate({ weeklySchedule, overrides }: Schedule, date: CalendarDate): DateHours;
/** Turns a day's hours, plus what the previous day spilled over midnight, into canonical windows. */
declare function resolveDayWindows(hours: readonly DayHours[], source?: Exclude<DayWindowSource, 'spillover'>, spilloverFromPrev?: readonly Interval[]): DayWindows;
/** A closing override wins over a shift that spilled in from the night before; a weekday without slots does not. */
declare function resolveDay(schedule: Schedule, date: CalendarDate, spilloverFromPrev?: readonly Interval[]): DayResolution;
/** Takes the daily break out of the windows; a break without both valid ends changes nothing. */
declare function applyBreak<T extends Interval>(windows: readonly T[], { breakStart, breakEnd }: SchedulingRules): T[];
/** Whether anything can be booked from `today` on: some weekly hours, or a dated opening still ahead. */
declare function isSchedulable({ weeklySchedule, overrides }: Schedule, today: CalendarDate): boolean;

/**
 * Appointments, busy time and `notBefore` are local minutes: wall-clock minutes since 1970-01-01 00:00
 * in the schedule's own time zone. The caller owns the conversion from and to instants.
 */
interface SlotQuery {
    /** Both ends inclusive. */
    from: CalendarDate;
    to: CalendarDate;
    appointments?: readonly Interval[];
    /** Time taken outside this schedule, such as an external calendar. The buffer does not apply to it. */
    busy?: readonly Interval[];
    notBefore?: number;
}
/** `start` and `end` are minutes from that date's midnight. */
interface BookableSlot {
    date: CalendarDate;
    start: number;
    end: number;
}
declare function toLocalMinutes(date: CalendarDate, minuteOfDay?: number): number;
declare function fromLocalMinutes(localMinutes: number): {
    date: CalendarDate;
    minute: number;
};
declare function slotDuration(rules: SchedulingRules): number;
declare function slotBuffer(rules: SchedulingRules): number;
/** `null` when the rules set no hourly limit. */
declare function hourlyCapacity(rules: SchedulingRules): number | null;
/**
 * Every slot the schedule offers in the range: one per duration plus buffer inside each working window,
 * minus what starts before `notBefore`, what comes within the buffer of an appointment, what overlaps
 * busy time, and what starts in an hour that already holds its limit of appointments.
 */
declare function generateSlots(availability: DoctorAvailability, query: SlotQuery): BookableSlot[];

export { AVAILABILITY_TEMPLATES, AVAILABILITY_VERSION, AvailabilityError, AvailabilityTemplate, type BookableSlot, COMMON_EXCEPTION_REASONS, CalendarDate, type CalendarDateStyle, DAYS_OF_WEEK, DEFAULT_BREAK_END, DEFAULT_BREAK_START, DEFAULT_CLINIC_ZONE, DEFAULT_RULES, DEFAULT_WORK_END, DEFAULT_WORK_START, type DateHours, DateOverride, type DayHours, type DayResolution, type DayWindow, type DayWindowSource, type DayWindows, DoctorAvailability, type Interval, MINUTES_PER_DAY, SLOT_DURATION_CHOICES, type ScheduleGap, SchedulingRules, type SlotQuery, TimeOfDay, WEEKDAYS, WEEKEND, WeekSchedule, WeeklySlot, addDays, applyBreak, availabilityFromWeek, calendarDateIn, clinicZone, complementIntervals, dayOfWeek, daysBetween, emptyAvailability, findConflict, findGaps, formatCalendarDate, formatClinicDateTime, fromLocalMinutes, generateSlots, groupByDay, hasBlockingErrors, hourlyCapacity, hoursForDate, intervalsOverlap, isEndAfterStart, isSchedulable, isValidDate, isValidTime, mergeIntervals, minutesToTime, resolveDay, resolveDayWindows, slotBuffer, slotDuration, slotsOverlap, subtractInterval, suggestNextSlot, timeToMinutes, toCalendarDate, toLocalMinutes, validateAvailability, weeklyHours, workingDays };
