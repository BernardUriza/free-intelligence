import type { CalendarDate } from './types';

/** The zone a clinic keeps when it names none. */
export const DEFAULT_CLINIC_ZONE = 'America/Mexico_City';

const LOCALE = 'es-MX';

/**
 * The clinic's IANA zone: the default when none is given, the value itself when it is a zone.
 *
 * @throws RangeError when `value` is not an IANA zone, so a typo in configuration fails loudly
 */
export function clinicZone(value?: string | null): string {
  const zone = value?.trim();
  if (!zone) return DEFAULT_CLINIC_ZONE;
  try {
    new Intl.DateTimeFormat(LOCALE, { timeZone: zone });
  } catch {
    throw new RangeError(`"${zone}" is not an IANA time zone`);
  }
  return zone;
}

/** How a calendar day reads: `long` "Martes, 15 de diciembre", `short` "Mar, 15 de dic de 2026", `plain` "15 de diciembre de 2026", `month` "Diciembre de 2026". */
export type CalendarDateStyle = 'long' | 'short' | 'plain' | 'month';

const DATE_STYLES: Record<CalendarDateStyle, Intl.DateTimeFormatOptions> = {
  long: { weekday: 'long', day: 'numeric', month: 'long' },
  short: { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
  plain: { day: 'numeric', month: 'long', year: 'numeric' },
  month: { month: 'long', year: 'numeric' },
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * A calendar day in Mexican Spanish, capitalized. The day is a wall date, so no zone moves it.
 *
 * @param date `YYYY-MM-DD`
 * @param style see {@link CalendarDateStyle}
 */
export function formatCalendarDate(date: CalendarDate, style: CalendarDateStyle): string {
  const [year, month, day] = date.split('-').map(Number);
  const noon = new Date(Date.UTC(year, month - 1, day, 12));
  return capitalize(new Intl.DateTimeFormat(LOCALE, { ...DATE_STYLES[style], timeZone: 'UTC' }).format(noon));
}

/**
 * An instant as the clinic's clock reads it: "mar 15 de dic, 10:30 a.m.".
 *
 * @param instant an ISO string or a Date
 * @param zone the clinic's IANA zone, see {@link clinicZone}
 */
export function formatClinicDateTime(instant: string | Date, zone: string): string {
  return new Date(instant).toLocaleString(LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: zone,
  });
}
