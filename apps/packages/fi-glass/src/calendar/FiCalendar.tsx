'use client';

import { forwardRef, useMemo } from 'react';
import type { CalendarOptions } from '@fullcalendar/core';
import esLocale from '@fullcalendar/core/locales/es';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { CALENDAR_DEFAULTS, CALENDAR_HOURS, type CalendarHours } from './presets';
import { eventsInZone, wallClock } from './wallClock';

const PLUGINS = [timeGridPlugin, dayGridPlugin, interactionPlugin];
const LOCALES = [esLocale];

export type FiCalendarHandle = FullCalendar;

/** Every FullCalendar option passes through and wins over the house default. */
export interface FiCalendarProps extends CalendarOptions {
  hours?: CalendarHours;
  // An IANA zone: events and the now line follow its clock, whatever the browser's.
  // Dates handed back (dateClick, the range of an event function) are then that wall clock read as UTC.
  zone?: string;
  /** `inherit` takes the tokens of the surface around it. */
  theme?: 'dark' | 'light' | 'inherit';
  className?: string;
}

export const FiCalendar = forwardRef<FiCalendarHandle, FiCalendarProps>(function FiCalendar(
  { hours = 'business', theme = 'dark', zone, className, ...options },
  ref,
) {
  const isClickable = Boolean(options.dateClick || options.selectable);
  // Same options object while zone and events stand still: a new events function would make the calendar load again.
  const { events } = options;
  const zoned = useMemo(
    () => (zone ? { timeZone: 'UTC', now: () => wallClock(new Date(), zone), events: eventsInZone(events, zone) } : null),
    [zone, events],
  );
  return (
    <div
      className={className ? `fi-calendar ${className}` : 'fi-calendar'}
      data-theme={theme}
      data-clickable={isClickable || undefined}
    >
      <FullCalendar
        ref={ref}
        plugins={PLUGINS}
        locales={LOCALES}
        {...CALENDAR_DEFAULTS}
        {...CALENDAR_HOURS[hours]}
        {...options}
        {...zoned}
      />
    </div>
  );
});
