import { EventInput } from "@fullcalendar/core";
import { DateOverride, DoctorAvailability, WeeklySlot } from "@free-intelligence/core/availability";
export type AvailabilityEventKind = 'available' | 'override' | 'closed' | 'day-off';
export interface AvailabilityEventsOptions {
  from: Date;
  days: number;
  availableLabel?: string;
  overrideLabel?: string;
}
export interface BusinessHours {
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
}
export declare function closedDayEvent({ date, reason }: Pick<DateOverride, 'date' | 'reason'>): EventInput;
export declare function availabilityEvents({ weeklySchedule, overrides }: Pick<DoctorAvailability, 'weeklySchedule' | 'overrides'>, { from, days, availableLabel, overrideLabel }: AvailabilityEventsOptions): EventInput[];
export declare function businessHours(weeklySchedule: WeeklySlot[]): BusinessHours[];