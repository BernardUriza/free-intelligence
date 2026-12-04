import { describe, expect, it } from 'vitest';
import type { EventInput } from '@fullcalendar/core';
import { inZone } from './wallClock';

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
