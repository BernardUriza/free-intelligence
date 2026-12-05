import { AvailabilityTemplate, DoctorAvailability, SchedulingRules } from "./types.js";
export declare const AVAILABILITY_VERSION = 1;
export declare const DAYS_OF_WEEK: readonly [{
  readonly value: 0;
  readonly label: "Domingo";
  readonly short: "Dom";
  readonly abbr: "D";
}, {
  readonly value: 1;
  readonly label: "Lunes";
  readonly short: "Lun";
  readonly abbr: "L";
}, {
  readonly value: 2;
  readonly label: "Martes";
  readonly short: "Mar";
  readonly abbr: "M";
}, {
  readonly value: 3;
  readonly label: "Miércoles";
  readonly short: "Mié";
  readonly abbr: "X";
}, {
  readonly value: 4;
  readonly label: "Jueves";
  readonly short: "Jue";
  readonly abbr: "J";
}, {
  readonly value: 5;
  readonly label: "Viernes";
  readonly short: "Vie";
  readonly abbr: "V";
}, {
  readonly value: 6;
  readonly label: "Sábado";
  readonly short: "Sáb";
  readonly abbr: "S";
}];
export declare const WEEKDAYS: readonly [1, 2, 3, 4, 5];
export declare const WEEKEND: readonly [0, 6];
export declare const DEFAULT_WORK_START = "09:00";
export declare const DEFAULT_WORK_END = "18:00";
export declare const DEFAULT_BREAK_START = "13:00";
export declare const DEFAULT_BREAK_END = "14:00";
export declare const SLOT_DURATION_CHOICES: readonly [15, 20, 30, 45, 60];
export declare const DEFAULT_RULES: Readonly<SchedulingRules>;
export declare const COMMON_EXCEPTION_REASONS: readonly ["Vacaciones", "Día festivo", "Conferencia", "Capacitación", "Cita personal", "Enfermedad", "Emergencia familiar"];
export declare function emptyAvailability(): DoctorAvailability;
export declare const AVAILABILITY_TEMPLATES: AvailabilityTemplate[];