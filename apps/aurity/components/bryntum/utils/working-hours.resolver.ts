import type { Doctor, WorkingHour } from '@/components/bryntum/utils/appointment-transform.utils';
import { TemporalAPI, getClinicTimeZone } from '@/lib/temporal';
import {
  MINUTES_PER_DAY,
  hoursForDate,
  resolveDay,
  resolveDayWindows,
  type DoctorAvailability,
  type Interval,
} from '@free-intelligence/core/availability';

const Temporal = TemporalAPI;

type ZonedDateTime = {
  epochNanoseconds: number;
  epochMilliseconds: number;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  add(duration: { days?: number }): ZonedDateTime;
};

type PlainDate = {
  year: number;
  month: number;
  day: number;
  dayOfWeek: number;
  toString(): string;
};

export type ResolvedWindow = {
  start: ZonedDateTime;
  end: ZonedDateTime;
  source: 'override' | 'weekly' | 'legacy' | 'spillover';
  legacyDerived?: boolean;
};

export type DayResolution = {
  dateISO: string;
  windows: ResolvedWindow[];
  nonWorking: ResolvedWindow[];
  spilloverNext: ResolvedWindow[];
  mergesApplied: boolean;
  fullDayOff: boolean;
  totalMinutes: number;
};

type Schedule = Pick<DoctorAvailability, 'weeklySchedule' | 'overrides'>;

/** `working_hours` arrives as a core availability object, or as the flat list older records carry. */
function toSchedule(workingHours: unknown): Schedule {
  if (workingHours && typeof workingHours === 'object' && 'version' in workingHours) {
    return workingHours as DoctorAvailability;
  }
  if (!Array.isArray(workingHours)) return { weeklySchedule: [], overrides: [] };
  const flat = workingHours as WorkingHour[];
  return {
    weeklySchedule: flat
      .filter((entry) => !entry.date && entry.day !== undefined)
      .map(({ day, start, end }) => ({ day: day as number, start, end })),
    overrides: flat
      .filter((entry) => entry.date)
      .map(({ date, start, end, fullDayClosed, reason }) => ({
        date: date as string,
        start: start || undefined,
        end: end || undefined,
        fullDayClosed: Boolean(fullDayClosed),
        reason,
      })),
  };
}

function zonedAt(day: { year: number; month: number; day: number }, minute: number, timeZone: string): ZonedDateTime {
  const midnight: ZonedDateTime = Temporal.ZonedDateTime.from({ timeZone, year: day.year, month: day.month, day: day.day });
  if (minute >= MINUTES_PER_DAY) return midnight.add({ days: 1 });
  return Temporal.ZonedDateTime.from({
    timeZone,
    year: day.year,
    month: day.month,
    day: day.day,
    hour: Math.floor(minute / 60),
    minute: minute % 60,
  });
}

const minuteOfDay = (moment: ZonedDateTime): number => moment.hour * 60 + moment.minute;

export function resolveWorkingDay(
  doctor: Doctor,
  targetDate: PlainDate,
  timeZone = getClinicTimeZone(),
  spilloverFromPrev: ResolvedWindow[] = []
): DayResolution {
  const dateISO = targetDate.toString();
  const schedule = toSchedule(doctor.working_hours);
  const carried: Interval[] = spilloverFromPrev.map((window) => ({
    start: minuteOfDay(window.start),
    end: minuteOfDay(window.end),
  }));
  const carriedIsLegacy = spilloverFromPrev.some((window) => window.legacyDerived);

  const own = hoursForDate(schedule, dateISO);
  const legacy = own.source === 'weekly' && own.closed && Boolean(doctor.work_start_time && doctor.work_end_time);
  const resolved = legacy
    ? resolveDayWindows([{ start: doctor.work_start_time as string, end: doctor.work_end_time as string }], 'weekly', carried)
    : resolveDay(schedule, dateISO, carried);

  const nextDay = zonedAt(targetDate, MINUTES_PER_DAY, timeZone);
  const windows = resolved.windows.map((window): ResolvedWindow => {
    const fromLegacy = window.source === 'spillover' ? carriedIsLegacy : legacy;
    return {
      start: zonedAt(targetDate, window.start, timeZone),
      end: zonedAt(targetDate, window.end, timeZone),
      source: legacy && window.source !== 'spillover' ? 'legacy' : window.source,
      ...(fromLegacy ? { legacyDerived: true } : {}),
    };
  });

  return {
    dateISO,
    windows,
    nonWorking: resolved.nonWorking.map((range) => ({
      start: zonedAt(targetDate, range.start, timeZone),
      end: zonedAt(targetDate, range.end, timeZone),
      source: 'override',
    })),
    spilloverNext: resolved.spilloverNext.map((range) => ({
      start: zonedAt(nextDay, range.start, timeZone),
      end: zonedAt(nextDay, range.end, timeZone),
      source: 'spillover',
      ...(legacy ? { legacyDerived: true } : {}),
    })),
    mergesApplied: resolved.mergesApplied,
    fullDayOff: windows.length === 0,
    totalMinutes: windows.reduce(
      (total, window) => total + Math.floor((window.end.epochMilliseconds - window.start.epochMilliseconds) / 60000),
      0
    ),
  };
}

export function zonedToDate(zdt: ZonedDateTime): Date {
  return new Date(zdt.epochMilliseconds);
}

export function isDateInWorkingHours(doctor: Doctor, date: Date): boolean {
  const timeZone = getClinicTimeZone();
  const plainDate = Temporal.Instant.from(date.toISOString()).toZonedDateTimeISO(timeZone).toPlainDate();
  const moment = date.getTime();
  return resolveWorkingDay(doctor, plainDate, timeZone).windows.some(
    (window) => moment >= window.start.epochMilliseconds && moment < window.end.epochMilliseconds
  );
}
