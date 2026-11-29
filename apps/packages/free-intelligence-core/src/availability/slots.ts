import { applyBreak, resolveDay } from './day';
import { DEFAULT_RULES } from './defaults';
import { intervalsOverlap, type Interval } from './intervals';
import { addDays, daysBetween } from './time';
import type { CalendarDate, DoctorAvailability, SchedulingRules } from './types';

const EPOCH: CalendarDate = '1970-01-01';
const MINUTES_PER_DAY = 24 * 60;
const SHORTEST_SLOT = 5;

/**
 * Appointments, busy time and `notBefore` are local minutes: wall-clock minutes since 1970-01-01 00:00
 * in the schedule's own time zone. The caller owns the conversion from and to instants.
 */
export interface SlotQuery {
  /** Both ends inclusive. */
  from: CalendarDate;
  to: CalendarDate;
  appointments?: readonly Interval[];
  /** Time taken outside this schedule, such as an external calendar. The buffer does not apply to it. */
  busy?: readonly Interval[];
  notBefore?: number;
}

/** `start` and `end` are minutes from that date's midnight. */
export interface BookableSlot {
  date: CalendarDate;
  start: number;
  end: number;
}

export function toLocalMinutes(date: CalendarDate, minuteOfDay = 0): number {
  return daysBetween(EPOCH, date) * MINUTES_PER_DAY + minuteOfDay;
}

export function fromLocalMinutes(localMinutes: number): { date: CalendarDate; minute: number } {
  const days = Math.floor(localMinutes / MINUTES_PER_DAY);
  return { date: addDays(EPOCH, days), minute: localMinutes - days * MINUTES_PER_DAY };
}

export function slotDuration(rules: SchedulingRules): number {
  return Math.max(SHORTEST_SLOT, Math.trunc(rules.minSlotDuration ?? (DEFAULT_RULES.minSlotDuration as number)));
}

export function slotBuffer(rules: SchedulingRules): number {
  return Math.max(0, Math.trunc(rules.bufferBetweenAppointments ?? 0));
}

/** `null` when the rules set no hourly limit. */
export function hourlyCapacity(rules: SchedulingRules): number | null {
  const { maxPatientsPerHour } = rules;
  return maxPatientsPerHour === undefined || maxPatientsPerHour === null ? null : Math.max(1, Math.trunc(maxPatientsPerHour));
}

const hourOf = (localMinutes: number): number => Math.floor(localMinutes / 60);

/**
 * Every slot the schedule offers in the range: one per duration plus buffer inside each working window,
 * minus what starts before `notBefore`, what comes within the buffer of an appointment, what overlaps
 * busy time, and what starts in an hour that already holds its limit of appointments.
 */
export function generateSlots(availability: DoctorAvailability, query: SlotQuery): BookableSlot[] {
  const { rules } = availability;
  const { from, to, appointments = [], busy = [], notBefore = -Infinity } = query;
  const duration = slotDuration(rules);
  const buffer = slotBuffer(rules);
  const capacity = hourlyCapacity(rules);

  const bookedPerHour = new Map<number, number>();
  for (const { start } of appointments) bookedPerHour.set(hourOf(start), (bookedPerHour.get(hourOf(start)) ?? 0) + 1);
  const guarded = appointments.map(({ start, end }) => ({ start: start - buffer, end: end + buffer }));

  const slots: BookableSlot[] = [];
  let spillover = resolveDay(availability, addDays(from, -1)).spilloverNext;
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const day = resolveDay(availability, date, spillover);
    const midnight = toLocalMinutes(date);
    for (const window of applyBreak(day.windows, rules)) {
      for (let start = window.start; start + duration <= window.end; start += duration + buffer) {
        const local = { start: midnight + start, end: midnight + start + duration };
        if (local.start < notBefore) continue;
        if (guarded.some((taken) => intervalsOverlap(local, taken))) continue;
        if (busy.some((taken) => intervalsOverlap(local, taken))) continue;
        if (capacity !== null && (bookedPerHour.get(hourOf(local.start)) ?? 0) >= capacity) continue;
        slots.push({ date, start, end: start + duration });
      }
    }
    spillover = day.spilloverNext;
  }
  return slots;
}
