import { Interval } from "./intervals.js";
import { CalendarDate, DateOverride, DoctorAvailability, SchedulingRules, TimeOfDay, WeeklySlot } from "./types.js";
type Schedule = Pick<DoctorAvailability, 'weeklySchedule' | 'overrides'>;
/** `end` may be `24:00`; an `end` at or before `start` runs past midnight into the next day. */
export interface DayHours {
  start: TimeOfDay;
  end: TimeOfDay;
}
export type DayWindowSource = 'override' | 'weekly' | 'spillover';
/** Minutes from that day's midnight. */
export interface DayWindow extends Interval {
  source: DayWindowSource;
}
/** The hours that govern one date, before any merging: an override replaces the weekly pattern. */
export interface DateHours {
  date: CalendarDate;
  source: 'override' | 'weekly';
  /** An override closed the day or left its hours blank, or the weekday has no slots. */
  closed: boolean;
  hours: DayHours[];
  overrides: DateOverride[];
  slots: WeeklySlot[];
}
export interface DayWindows {
  /** Merged, sorted and clipped to the day. */
  windows: DayWindow[];
  nonWorking: Interval[];
  /** What runs past midnight, in minutes of the next day. */
  spilloverNext: Interval[];
  mergesApplied: boolean;
  totalMinutes: number;
}
export interface DayResolution extends DayWindows {
  date: CalendarDate;
  fullDayOff: boolean;
}
export declare function hoursForDate({ weeklySchedule, overrides }: Schedule, date: CalendarDate): DateHours;
/** Turns a day's hours, plus what the previous day spilled over midnight, into canonical windows. */
export declare function resolveDayWindows(hours: readonly DayHours[], source?: Exclude<DayWindowSource, 'spillover'>, spilloverFromPrev?: readonly Interval[]): DayWindows;
/** A closing override wins over a shift that spilled in from the night before; a weekday without slots does not. */
export declare function resolveDay(schedule: Schedule, date: CalendarDate, spilloverFromPrev?: readonly Interval[]): DayResolution;
/** Takes the daily break out of the windows; a break without both valid ends changes nothing. */
export declare function applyBreak<T extends Interval>(windows: readonly T[], { breakStart, breakEnd }: SchedulingRules): T[];
/** Whether anything can be booked from `today` on: some weekly hours, or a dated opening still ahead. */
export declare function isSchedulable({ weeklySchedule, overrides }: Schedule, today: CalendarDate): boolean;
export {};