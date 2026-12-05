import { DateOverride, DoctorAvailability, SchedulingRules, WeekSchedule, WeeklySlot } from "./types.js";
export declare function groupByDay(weeklySchedule: WeeklySlot[]): WeekSchedule;
export declare function availabilityFromWeek(week: WeekSchedule, overrides: DateOverride[], rules: SchedulingRules): DoctorAvailability;
/** `null` when the day has no room left before midnight. */
export declare function suggestNextSlot(day: number, existing: WeeklySlot[]): WeeklySlot | null;
export declare function weeklyHours(availability: DoctorAvailability): number;
export declare function workingDays(availability: DoctorAvailability): number[];