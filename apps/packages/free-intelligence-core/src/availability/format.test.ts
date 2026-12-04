import { describe, expect, it } from 'vitest';
import { DEFAULT_CLINIC_ZONE, clinicZone, formatCalendarDate, formatClinicDateTime } from './format';

describe('clinicZone', () => {
  it('defaults when the value is missing or blank', () => {
    expect(clinicZone()).toBe(DEFAULT_CLINIC_ZONE);
    expect(clinicZone(null)).toBe(DEFAULT_CLINIC_ZONE);
    expect(clinicZone('  ')).toBe(DEFAULT_CLINIC_ZONE);
  });

  it('keeps a real zone and refuses a typo', () => {
    expect(clinicZone(' America/Tijuana ')).toBe('America/Tijuana');
    expect(() => clinicZone('America/Mexico_Cty')).toThrow(RangeError);
  });
});

describe('formatCalendarDate', () => {
  it.each([
    ['long', 'Martes, 15 de diciembre'],
    ['short', 'Mar, 15 de dic de 2026'],
    ['plain', '15 de diciembre de 2026'],
    ['month', 'Diciembre de 2026'],
  ] as const)('%s', (style, text) => {
    expect(formatCalendarDate('2026-12-15', style)).toBe(text);
  });

  it('a first of the month stays on its day', () => {
    expect(formatCalendarDate('2026-11-01', 'long')).toBe('Domingo, 1 de noviembre');
  });
});

describe('formatClinicDateTime', () => {
  it('reads the instant on the clinic clock', () => {
    expect(formatClinicDateTime('2026-12-15T16:30:00Z', 'America/Mexico_City')).toBe('mar 15 de dic, 10:30 a.m.');
    expect(formatClinicDateTime(new Date('2026-12-15T16:30:00Z'), 'America/Tijuana')).toBe('mar 15 de dic, 08:30 a.m.');
  });
});
