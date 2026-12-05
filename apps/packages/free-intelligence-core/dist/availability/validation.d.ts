import { AvailabilityError, DoctorAvailability, WeeklySlot } from "./types.js";
export declare function slotsOverlap(a: WeeklySlot, b: WeeklySlot): boolean;
export declare function validateAvailability(availability: DoctorAvailability): AvailabilityError[];
export declare function hasBlockingErrors(errors: AvailabilityError[]): boolean;
export interface ScheduleGap {
  day: number;
  from: string;
  to: string;
}
export declare function findGaps(slots: WeeklySlot[]): ScheduleGap[];