// src/availability/defaults.ts
const AVAILABILITY_VERSION = 1;
const DAYS_OF_WEEK = [
	{
		value: 0,
		label: "Domingo",
		short: "Dom",
		abbr: "D"
	},
	{
		value: 1,
		label: "Lunes",
		short: "Lun",
		abbr: "L"
	},
	{
		value: 2,
		label: "Martes",
		short: "Mar",
		abbr: "M"
	},
	{
		value: 3,
		label: "Miércoles",
		short: "Mié",
		abbr: "X"
	},
	{
		value: 4,
		label: "Jueves",
		short: "Jue",
		abbr: "J"
	},
	{
		value: 5,
		label: "Viernes",
		short: "Vie",
		abbr: "V"
	},
	{
		value: 6,
		label: "Sábado",
		short: "Sáb",
		abbr: "S"
	}
];
const WEEKDAYS = [
	1,
	2,
	3,
	4,
	5
];
const WEEKEND = [0, 6];
const DEFAULT_WORK_START = "09:00";
const DEFAULT_WORK_END = "18:00";
const DEFAULT_BREAK_START = "13:00";
const DEFAULT_BREAK_END = "14:00";
const SLOT_DURATION_CHOICES = [
	15,
	20,
	30,
	45,
	60
];
const DEFAULT_RULES = {
	minSlotDuration: 15,
	maxPatientsPerHour: 4,
	bufferBetweenAppointments: 5
};
const COMMON_EXCEPTION_REASONS = [
	"Vacaciones",
	"Día festivo",
	"Conferencia",
	"Capacitación",
	"Cita personal",
	"Enfermedad",
	"Emergencia familiar"
];
function emptyAvailability() {
	return {
		version: 1,
		weeklySchedule: [],
		overrides: [],
		rules: { ...DEFAULT_RULES }
	};
}
const everyDay = (days, ...hours) => days.flatMap((day) => hours.map((slot) => ({
	day,
	...slot
})));
const AVAILABILITY_TEMPLATES = [
	{
		id: "standard-9-5",
		name: "Estándar 9-18 (L-V)",
		description: "9:00 - 18:00, lunes a viernes, fines de semana libres",
		weeklySchedule: everyDay(WEEKDAYS, {
			start: "09:00",
			end: "18:00"
		})
	},
	{
		id: "morning-clinic",
		name: "Clínica Matutina (L-V)",
		description: "8:00 - 14:00, lunes a viernes",
		weeklySchedule: everyDay(WEEKDAYS, {
			start: "08:00",
			end: "14:00"
		})
	},
	{
		id: "afternoon-clinic",
		name: "Clínica Vespertina (L-V)",
		description: "15:00 - 21:00, lunes a viernes",
		weeklySchedule: everyDay(WEEKDAYS, {
			start: "15:00",
			end: "21:00"
		})
	},
	{
		id: "split-shift",
		name: "Turno Partido (L-V)",
		description: "9:00 - 13:00 y 16:00 - 20:00, lunes a viernes",
		weeklySchedule: everyDay(WEEKDAYS, {
			start: "09:00",
			end: "13:00",
			label: "Mañana"
		}, {
			start: "16:00",
			end: "20:00",
			label: "Tarde"
		})
	},
	{
		id: "weekend-doctor",
		name: "Doctor de Fin de Semana",
		description: "10:00 - 14:00, sábado y domingo",
		weeklySchedule: everyDay(WEEKEND, {
			start: "10:00",
			end: "14:00"
		})
	},
	{
		id: "full-week",
		name: "Semana Completa",
		description: "9:00 - 18:00, todos los días",
		weeklySchedule: everyDay([
			0,
			...WEEKDAYS,
			6
		], {
			start: "09:00",
			end: "18:00"
		})
	}
];
export { AVAILABILITY_TEMPLATES, AVAILABILITY_VERSION, COMMON_EXCEPTION_REASONS, DAYS_OF_WEEK, DEFAULT_BREAK_END, DEFAULT_BREAK_START, DEFAULT_RULES, DEFAULT_WORK_END, DEFAULT_WORK_START, SLOT_DURATION_CHOICES, WEEKDAYS, WEEKEND, emptyAvailability };

//# sourceMappingURL=defaults.js.map