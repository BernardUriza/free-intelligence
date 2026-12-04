import type { EventInput } from '@fullcalendar/core';
import { hoursForDate, toCalendarDate, type DateOverride, type DoctorAvailability, type WeeklySlot } from '@free-intelligence/core/availability';

export type AvailabilityEventKind = 'available' | 'override' | 'closed' | 'day-off';

export interface AvailabilityEventsOptions {
  from: Date;
  days: number;
  availableLabel?: string;
  overrideLabel?: string;
}

export interface BusinessHours {
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
}

const eventClass = (kind: AvailabilityEventKind) => [`fi-calendar-event--${kind}`];

const wholeDay = (kind: AvailabilityEventKind, date: string, reason?: string): EventInput => ({
  id: `${kind}-${date}`,
  start: date,
  allDay: true,
  display: 'background',
  classNames: eventClass(kind),
  extendedProps: { kind, reason },
});

const block = (kind: AvailabilityEventKind, date: string, index: number, hours: { start: string; end: string }, title: string): EventInput => ({
  id: `${kind}-${date}-${index}`,
  title,
  start: `${date}T${hours.start}:00`,
  end: `${date}T${hours.end}:00`,
  classNames: eventClass(kind),
  extendedProps: { kind },
});

export function closedDayEvent({ date, reason }: Pick<DateOverride, 'date' | 'reason'>): EventInput {
  return wholeDay('closed', date, reason);
}

export function availabilityEvents(
  { weeklySchedule, overrides }: Pick<DoctorAvailability, 'weeklySchedule' | 'overrides'>,
  { from, days, availableLabel = 'Disponible', overrideLabel = 'Horario especial' }: AvailabilityEventsOptions,
): EventInput[] {
  return Array.from({ length: days }, (_, offset) => {
    const date = toCalendarDate(new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset));
    const day = hoursForDate({ weeklySchedule, overrides }, date);

    if (day.source === 'override') {
      if (day.closed) return [closedDayEvent(day.overrides.find((override) => override.fullDayClosed) ?? day.overrides[0] ?? { date })];
      return day.hours.map((hours, index) => block('override', date, index, hours, day.overrides[index]?.reason || overrideLabel));
    }
    if (day.closed) return [wholeDay('day-off', date)];
    return day.slots.map((slot, index) => block('available', date, index, slot, slot.label || availableLabel));
  }).flat();
}

export function businessHours(weeklySchedule: WeeklySlot[]): BusinessHours[] {
  return weeklySchedule.map(({ day, start, end }) => ({ daysOfWeek: [day], startTime: start, endTime: end }));
}
