import { CalendarDate } from "./types.js";
/** The zone a clinic keeps when it names none. */
export declare const DEFAULT_CLINIC_ZONE = "America/Mexico_City";
/**
 * The clinic's IANA zone: the default when none is given, the value itself when it is a zone.
 *
 * @throws RangeError when `value` is not an IANA zone, so a typo in configuration fails loudly
 */
export declare function clinicZone(value?: string | null): string;
/** How a calendar day reads: `long` "Martes, 15 de diciembre", `short` "Mar, 15 de dic de 2026", `plain` "15 de diciembre de 2026", `month` "Diciembre de 2026". */
export type CalendarDateStyle = 'long' | 'short' | 'plain' | 'month';
/**
 * A calendar day in Mexican Spanish, capitalized. The day is a wall date, so no zone moves it.
 *
 * @param date `YYYY-MM-DD`
 * @param style see {@link CalendarDateStyle}
 */
export declare function formatCalendarDate(date: CalendarDate, style: CalendarDateStyle): string;
/**
 * An instant as the clinic's clock reads it: "mar 15 de dic, 10:30 a.m.".
 *
 * @param instant an ISO string or a Date
 * @param zone the clinic's IANA zone, see {@link clinicZone}
 */
export declare function formatClinicDateTime(instant: string | Date, zone: string): string;