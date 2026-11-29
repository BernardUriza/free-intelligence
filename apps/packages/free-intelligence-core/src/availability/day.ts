import { complementIntervals, mergeIntervals, subtractInterval, type Interval } from './intervals';
import { MINUTES_PER_DAY, dayOfWeek, isEndAfterStart, isValidTime, timeToMinutes } from './time';
import type { CalendarDate, DateOverride, DoctorAvailability, SchedulingRules, TimeOfDay, WeeklySlot } from './types';

type Schedule = Pick<DoctorAvailability, 'weeklySchedule' | 'overrides'>;

const CLOCK_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/;
const END_OF_DAY_PATTERN = /^24:00(?::00)?$/;
const WHOLE_DAY: Interval = { start: 0, end: MINUTES_PER_DAY };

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

function clockToMinutes(time: string, role: 'start' | 'end'): number {
  if (role === 'end' && END_OF_DAY_PATTERN.test(time)) return MINUTES_PER_DAY;
  const match = CLOCK_PATTERN.exec(time);
  if (!match) throw new RangeError(`Invalid ${role} time: "${time}" (expected HH:mm)`);
  return Number(match[1]) * 60 + Number(match[2]);
}

export function hoursForDate({ weeklySchedule, overrides }: Schedule, date: CalendarDate): DateHours {
  const dated = overrides.filter((override) => override.date === date);
  if (dated.length > 0) {
    const closed = dated.some((override) => override.fullDayClosed || !override.start || !override.end);
    const hours = closed ? [] : dated.map(({ start, end }) => ({ start: start as TimeOfDay, end: end as TimeOfDay }));
    return { date, source: 'override', closed, hours, overrides: dated, slots: [] };
  }
  const weekday = dayOfWeek(date);
  const slots = weeklySchedule.filter((slot) => slot.day === weekday);
  const hours = slots.map(({ start, end }) => ({ start, end }));
  return { date, source: 'weekly', closed: slots.length === 0, hours, overrides: [], slots };
}

/** Turns a day's hours, plus what the previous day spilled over midnight, into canonical windows. */
export function resolveDayWindows(
  hours: readonly DayHours[],
  source: Exclude<DayWindowSource, 'spillover'> = 'weekly',
  spilloverFromPrev: readonly Interval[] = [],
): DayWindows {
  const windows: DayWindow[] = [];
  const spilloverNext: Interval[] = [];
  for (const entry of hours) {
    const start = clockToMinutes(entry.start, 'start');
    const clockEnd = clockToMinutes(entry.end, 'end');
    const end = clockEnd > start ? clockEnd : clockEnd + MINUTES_PER_DAY;
    windows.push({ start, end: Math.min(end, MINUTES_PER_DAY), source });
    if (end > MINUTES_PER_DAY) spilloverNext.push({ start: 0, end: end - MINUTES_PER_DAY });
  }
  for (const { start, end } of spilloverFromPrev) {
    const clipped = { start: Math.max(start, 0), end: Math.min(end, MINUTES_PER_DAY) };
    if (clipped.end > clipped.start) windows.push({ ...clipped, source: 'spillover' });
  }
  const merged = mergeIntervals(windows);
  return {
    windows: merged,
    nonWorking: complementIntervals(merged, WHOLE_DAY),
    spilloverNext,
    mergesApplied: merged.length !== windows.length,
    totalMinutes: merged.reduce((total, window) => total + window.end - window.start, 0),
  };
}

/** A closing override wins over a shift that spilled in from the night before; a weekday without slots does not. */
export function resolveDay(
  schedule: Schedule,
  date: CalendarDate,
  spilloverFromPrev: readonly Interval[] = [],
): DayResolution {
  const { source, closed, hours } = hoursForDate(schedule, date);
  if (source === 'override' && closed) {
    return {
      date,
      windows: [],
      nonWorking: [WHOLE_DAY],
      spilloverNext: [],
      mergesApplied: false,
      totalMinutes: 0,
      fullDayOff: true,
    };
  }
  const resolved = resolveDayWindows(hours, source, spilloverFromPrev);
  return { date, ...resolved, fullDayOff: resolved.windows.length === 0 };
}

/** Takes the daily break out of the windows; a break without both valid ends changes nothing. */
export function applyBreak<T extends Interval>(windows: readonly T[], { breakStart, breakEnd }: SchedulingRules): T[] {
  if (!breakStart || !breakEnd || !isValidTime(breakStart) || !isValidTime(breakEnd)) return [...windows];
  if (!isEndAfterStart(breakStart, breakEnd)) return [...windows];
  return subtractInterval(windows, { start: timeToMinutes(breakStart), end: timeToMinutes(breakEnd) });
}

/** Whether anything can be booked from `today` on: some weekly hours, or a dated opening still ahead. */
export function isSchedulable({ weeklySchedule, overrides }: Schedule, today: CalendarDate): boolean {
  if (weeklySchedule.some((slot) => timeToMinutes(slot.end) > timeToMinutes(slot.start))) return true;
  return overrides.some((o) => o.date >= today && !o.fullDayClosed && Boolean(o.start) && Boolean(o.end));
}
