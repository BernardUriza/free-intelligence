import "@fullcalendar/core";
/** What a clock on the wall shows in a zone at this instant: `2026-12-01T10:30:00`, with no offset. */
export declare function wallClock(instant: string | number | Date, zone: string): string;
/** The instant a zone's clock shows as `wall`: the inverse of `wallClock`, for every date a zoned FiCalendar hands back. */
export declare function fromWallClock(wall: string | Date, zone: string): Date;