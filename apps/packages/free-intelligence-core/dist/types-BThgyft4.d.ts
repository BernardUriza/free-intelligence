/** `HH:mm`, 24 h. */
type TimeOfDay = string;
/** `YYYY-MM-DD`. */
type CalendarDate = string;
interface WeeklySlot {
    /** As JavaScript counts it: 0 is Sunday. */
    day: number;
    start: TimeOfDay;
    end: TimeOfDay;
    label?: string;
}
/** Replaces the weekly pattern on one date. Without `fullDayClosed` it carries its own hours. */
interface DateOverride {
    date: CalendarDate;
    start?: TimeOfDay;
    end?: TimeOfDay;
    fullDayClosed: boolean;
    reason?: string;
}
/** Durations are minutes. */
interface SchedulingRules {
    breakStart?: TimeOfDay;
    breakEnd?: TimeOfDay;
    minSlotDuration?: number;
    maxPatientsPerHour?: number;
    bufferBetweenAppointments?: number;
}
interface DoctorAvailability {
    version: number;
    weeklySchedule: WeeklySlot[];
    overrides: DateOverride[];
    rules: SchedulingRules;
}
type AvailabilityErrorType = 'overlap' | 'invalid_time' | 'end_before_start' | 'duplicate_date';
interface AvailabilityError {
    type: AvailabilityErrorType;
    day?: number;
    date?: CalendarDate;
    /** Position in that day's list, when the error belongs to one slot. */
    slotIndex?: number;
    message: string;
    severity: 'error' | 'warning';
}
/** Editing keeps the slots of a day that was switched off, so switching it back restores them. */
interface DaySchedule {
    isWorking: boolean;
    slots: WeeklySlot[];
}
type WeekSchedule = Record<number, DaySchedule>;
interface AvailabilityTemplate {
    id: string;
    name: string;
    description: string;
    weeklySchedule: WeeklySlot[];
}

export type { AvailabilityTemplate as A, CalendarDate as C, DoctorAvailability as D, SchedulingRules as S, TimeOfDay as T, WeeklySlot as W, AvailabilityError as a, WeekSchedule as b, DateOverride as c, AvailabilityErrorType as d, DaySchedule as e };
