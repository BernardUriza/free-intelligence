import { Interval } from "./intervals.js";
import { CalendarDate, DoctorAvailability, SchedulingRules } from "./types.js";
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
export declare function toLocalMinutes(date: CalendarDate, minuteOfDay?: number): number;
export declare function fromLocalMinutes(localMinutes: number): {
  date: CalendarDate;
  minute: number;
};
export declare function slotDuration(rules: SchedulingRules): number;
export declare function slotBuffer(rules: SchedulingRules): number;
/** `null` when the rules set no hourly limit. */
export declare function hourlyCapacity(rules: SchedulingRules): number | null;
/**
 * Every slot the schedule offers in the range: one per duration plus buffer inside each working window,
 * minus what starts before `notBefore`, what comes within the buffer of an appointment, what overlaps
 * busy time, and what starts in an hour that already holds its limit of appointments.
 */
export declare function generateSlots(availability: DoctorAvailability, query: SlotQuery): BookableSlot[];