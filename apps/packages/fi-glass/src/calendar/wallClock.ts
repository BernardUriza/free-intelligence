import type { EventInput, EventSourceFunc } from '@fullcalendar/core';

const HAS_OFFSET = /(Z|[+-]\d{2}:?\d{2})$/;

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(zone: string): Intl.DateTimeFormat {
  let found = formatters.get(zone);
  if (!found) {
    found = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    formatters.set(zone, found);
  }
  return found;
}

/** What a clock on the wall shows in a zone at this instant: `2026-12-01T10:30:00`, with no offset. */
export function wallClock(instant: string | number | Date, zone: string): string {
  const date = instant instanceof Date ? instant : new Date(instant);
  if (Number.isNaN(date.getTime())) throw new RangeError(`Not an instant: ${String(instant)}`);
  const part: Record<string, string> = {};
  for (const { type, value } of formatter(zone).formatToParts(date)) part[type] = value;
  return `${part.year}-${part.month}-${part.day}T${part.hour}:${part.minute}:${part.second}`;
}

// A time that names its instant is moved to the zone's wall clock; one without an offset already is wall clock.
function onTheWall(time: EventInput['start'], zone: string): EventInput['start'] {
  if (time instanceof Date || typeof time === 'number') return wallClock(time, zone);
  if (typeof time === 'string' && HAS_OFFSET.test(time)) return wallClock(time, zone);
  return time;
}

const eventsOnTheWall = (events: EventInput[], zone: string): EventInput[] =>
  events.map((event) => ({ ...event, start: onTheWall(event.start, zone), end: onTheWall(event.end, zone) }));

type EventsOption = EventInput[] | EventSourceFunc | undefined;

/** The same events, placed by the hour the zone's clock shows. A list or a loading function; anything else passes through. */
export function eventsInZone<T>(events: T, zone: string): T | EventsOption {
  if (Array.isArray(events)) return eventsOnTheWall(events as EventInput[], zone);
  if (typeof events !== 'function') return events;
  const load = events as unknown as EventSourceFunc;
  return (info, ok, bad) => {
    const answer = load(info, (loaded) => ok(eventsOnTheWall(loaded, zone)), bad);
    return answer ? answer.then((loaded) => eventsOnTheWall(loaded, zone)) : answer;
  };
}
