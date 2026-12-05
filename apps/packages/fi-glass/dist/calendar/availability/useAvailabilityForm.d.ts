import { AvailabilityError, DateOverride, DoctorAvailability, SchedulingRules, WeekSchedule, WeeklySlot } from "@free-intelligence/core/availability";
interface Draft {
  week: WeekSchedule;
  overrides: DateOverride[];
  rules: SchedulingRules;
}
export interface AvailabilityForm extends Draft {
  availability: DoctorAvailability;
  errors: AvailabilityError[];
  isValid: boolean;
  isDirty: boolean;
  setDayWorking: (day: number, isWorking: boolean) => void;
  addSlot: (day: number) => void;
  removeSlot: (day: number, index: number) => void;
  updateSlot: (day: number, index: number, changes: Partial<WeeklySlot>) => void;
  addOverride: (override: DateOverride) => void;
  removeOverride: (date: string) => void;
  updateOverride: (date: string, changes: Partial<DateOverride>) => void;
  updateRules: (changes: Partial<SchedulingRules>) => void;
  applyWeek: (weeklySchedule: WeeklySlot[]) => void;
  reset: () => void;
}
export declare function useAvailabilityForm(initial?: DoctorAvailability | null): AvailabilityForm;
export {};