import { describe, expect, it } from 'vitest';
import type { EventInput } from '@fullcalendar/core';
import { fromWallClock, inZone, wallClock } from './wallClock';

const ZONE = 'America/Mexico_City';
const raw: EventInput = { title: 'Cita', start: '2026-12-01T16:00:00Z', end: '2026-12-01T17:00:00Z' };

describe('inZone', () => {
  it('moves an instant onto the clinic wall clock', () => {
    expect(inZone(ZONE)(raw)).toMatchObject({ start: '2026-12-01T10:00:00', end: '2026-12-01T11:00:00' });
  });

  it('keeps the discard of a caller transform that returns false', () => {
    const own = (() => false) as unknown as (input: EventInput) => EventInput;
    expect(inZone(ZONE, own)(raw)).toBe(false);
  });

  it('places the original event when the caller transform returns nothing', () => {
    const own = (() => undefined) as unknown as (input: EventInput) => EventInput;
    expect(inZone(ZONE, own)(raw)).toMatchObject({ title: 'Cita', start: '2026-12-01T10:00:00' });
  });
});

describe('fromWallClock', () => {
  it('turns the date a zoned calendar hands back into the real instant', () => {
    const handedBack = new Date('2026-12-01T10:00:00Z');
    expect(fromWallClock(handedBack, ZONE).toISOString()).toBe('2026-12-01T16:00:00.000Z');
  });

  it('reads startStr and offset-less strings as the zone wall clock', () => {
    expect(fromWallClock('2026-12-01T10:00:00Z', ZONE).toISOString()).toBe('2026-12-01T16:00:00.000Z');
    expect(fromWallClock('2026-12-01T10:00:00', ZONE).toISOString()).toBe('2026-12-01T16:00:00.000Z');
  });

  it('round-trips with wallClock across a DST change', () => {
    for (const instant of ['2026-03-08T06:59:00Z', '2026-03-08T07:00:00Z', '2026-07-01T18:30:00Z']) {
      expect(fromWallClock(wallClock(instant, 'America/Chicago'), 'America/Chicago').toISOString()).toBe(new Date(instant).toISOString());
    }
  });
});
