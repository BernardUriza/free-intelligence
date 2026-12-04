// src/availability/defaults.ts
var AVAILABILITY_VERSION = 1;
var DAYS_OF_WEEK = [
  { value: 0, label: "Domingo", short: "Dom", abbr: "D" },
  { value: 1, label: "Lunes", short: "Lun", abbr: "L" },
  { value: 2, label: "Martes", short: "Mar", abbr: "M" },
  { value: 3, label: "Mi\xE9rcoles", short: "Mi\xE9", abbr: "X" },
  { value: 4, label: "Jueves", short: "Jue", abbr: "J" },
  { value: 5, label: "Viernes", short: "Vie", abbr: "V" },
  { value: 6, label: "S\xE1bado", short: "S\xE1b", abbr: "S" }
];
var WEEKDAYS = [1, 2, 3, 4, 5];
var WEEKEND = [0, 6];
var DEFAULT_WORK_START = "09:00";
var DEFAULT_WORK_END = "18:00";
var DEFAULT_BREAK_START = "13:00";
var DEFAULT_BREAK_END = "14:00";
var SLOT_DURATION_CHOICES = [15, 20, 30, 45, 60];
var DEFAULT_RULES = {
  minSlotDuration: 15,
  maxPatientsPerHour: 4,
  bufferBetweenAppointments: 5
};
var COMMON_EXCEPTION_REASONS = [
  "Vacaciones",
  "D\xEDa festivo",
  "Conferencia",
  "Capacitaci\xF3n",
  "Cita personal",
  "Enfermedad",
  "Emergencia familiar"
];
function emptyAvailability() {
  return { version: AVAILABILITY_VERSION, weeklySchedule: [], overrides: [], rules: { ...DEFAULT_RULES } };
}
var everyDay = (days, ...hours) => days.flatMap((day) => hours.map((slot) => ({ day, ...slot })));
var AVAILABILITY_TEMPLATES = [
  {
    id: "standard-9-5",
    name: "Est\xE1ndar 9-18 (L-V)",
    description: "9:00 - 18:00, lunes a viernes, fines de semana libres",
    weeklySchedule: everyDay(WEEKDAYS, { start: "09:00", end: "18:00" })
  },
  {
    id: "morning-clinic",
    name: "Cl\xEDnica Matutina (L-V)",
    description: "8:00 - 14:00, lunes a viernes",
    weeklySchedule: everyDay(WEEKDAYS, { start: "08:00", end: "14:00" })
  },
  {
    id: "afternoon-clinic",
    name: "Cl\xEDnica Vespertina (L-V)",
    description: "15:00 - 21:00, lunes a viernes",
    weeklySchedule: everyDay(WEEKDAYS, { start: "15:00", end: "21:00" })
  },
  {
    id: "split-shift",
    name: "Turno Partido (L-V)",
    description: "9:00 - 13:00 y 16:00 - 20:00, lunes a viernes",
    weeklySchedule: everyDay(
      WEEKDAYS,
      { start: "09:00", end: "13:00", label: "Ma\xF1ana" },
      { start: "16:00", end: "20:00", label: "Tarde" }
    )
  },
  {
    id: "weekend-doctor",
    name: "Doctor de Fin de Semana",
    description: "10:00 - 14:00, s\xE1bado y domingo",
    weeklySchedule: everyDay(WEEKEND, { start: "10:00", end: "14:00" })
  },
  {
    id: "full-week",
    name: "Semana Completa",
    description: "9:00 - 18:00, todos los d\xEDas",
    weeklySchedule: everyDay([0, ...WEEKDAYS, 6], { start: "09:00", end: "18:00" })
  }
];

// src/availability/time.ts
var MINUTES_PER_DAY = 24 * 60;
var TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
var DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
var twoDigits = (value) => String(value).padStart(2, "0");
function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}
function minutesToTime(minutes) {
  return `${twoDigits(Math.floor(minutes / 60) % 24)}:${twoDigits(minutes % 60)}`;
}
function isValidTime(time) {
  return TIME_PATTERN.test(time);
}
function isEndAfterStart(start, end) {
  return timeToMinutes(end) > timeToMinutes(start);
}
function isValidDate(date) {
  const match = DATE_PATTERN.exec(date);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}
function toCalendarDate(date) {
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}
function calendarDateIn(zone, instant = /* @__PURE__ */ new Date()) {
  const part = {};
  const format = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
  for (const { type, value } of format.formatToParts(instant)) part[type] = value;
  return `${part.year}-${part.month}-${part.day}`;
}
var MS_PER_DAY = 24 * 60 * 60 * 1e3;
function toUtc(date) {
  if (!isValidDate(date)) throw new RangeError(`Invalid calendar date: ${date}`);
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}
function addDays(date, days) {
  return new Date(toUtc(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}
function daysBetween(from, to) {
  return Math.round((toUtc(to) - toUtc(from)) / MS_PER_DAY);
}
function dayOfWeek(date) {
  return new Date(toUtc(date)).getUTCDay();
}

// src/availability/format.ts
var DEFAULT_CLINIC_ZONE = "America/Mexico_City";
var LOCALE = "es-MX";
function clinicZone(value) {
  const zone = value?.trim();
  if (!zone) return DEFAULT_CLINIC_ZONE;
  try {
    new Intl.DateTimeFormat(LOCALE, { timeZone: zone });
  } catch {
    throw new RangeError(`"${zone}" is not an IANA time zone`);
  }
  return zone;
}
var DATE_STYLES = {
  long: { weekday: "long", day: "numeric", month: "long" },
  short: { weekday: "short", day: "numeric", month: "short", year: "numeric" },
  plain: { day: "numeric", month: "long", year: "numeric" },
  month: { month: "long", year: "numeric" }
};
var capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
function formatCalendarDate(date, style) {
  const [year, month, day] = date.split("-").map(Number);
  const noon = new Date(Date.UTC(year, month - 1, day, 12));
  return capitalize(new Intl.DateTimeFormat(LOCALE, { ...DATE_STYLES[style], timeZone: "UTC" }).format(noon));
}
function formatClinicDateTime(instant, zone) {
  return new Date(instant).toLocaleString(LOCALE, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zone
  });
}

// src/availability/validation.ts
var MIN_SLOT_DURATION = 5;
function problemInHours(start, end) {
  if (!isValidTime(start)) return { type: "invalid_time", message: `Hora de inicio inv\xE1lida: ${start}` };
  if (!isValidTime(end)) return { type: "invalid_time", message: `Hora de fin inv\xE1lida: ${end}` };
  if (!isEndAfterStart(start, end)) {
    return {
      type: "end_before_start",
      message: `La hora de fin (${end}) debe ser posterior a la de inicio (${start})`
    };
  }
  return null;
}
function problemInOverride(override) {
  if (!isValidDate(override.date)) return { type: "invalid_time", message: `Fecha inv\xE1lida: ${override.date}` };
  if (override.fullDayClosed) return null;
  if (!override.start || !override.end) {
    return { type: "invalid_time", message: "Debe especificar hora de inicio y fin, o marcar como d\xEDa libre" };
  }
  return problemInHours(override.start, override.end);
}
function problemsInRules(rules) {
  const errors = [];
  const { breakStart, breakEnd, minSlotDuration, maxPatientsPerHour } = rules;
  if (breakStart && breakEnd) {
    const problem = problemInHours(breakStart, breakEnd);
    if (problem) errors.push({ ...problem, message: `Descanso: ${problem.message}`, severity: "error" });
  } else if (breakStart || breakEnd) {
    errors.push({
      type: "invalid_time",
      message: "Debe especificar tanto inicio como fin del descanso",
      severity: "warning"
    });
  }
  if (minSlotDuration !== void 0 && minSlotDuration < MIN_SLOT_DURATION) {
    errors.push({
      type: "invalid_time",
      message: `La duraci\xF3n m\xEDnima debe ser al menos ${MIN_SLOT_DURATION} minutos`,
      severity: "error"
    });
  }
  if (maxPatientsPerHour !== void 0 && maxPatientsPerHour < 1) {
    errors.push({ type: "invalid_time", message: "Debe permitir al menos 1 paciente por hora", severity: "error" });
  }
  return errors;
}
function slotsOverlap(a, b) {
  return a.day === b.day && timeToMinutes(a.start) < timeToMinutes(b.end) && timeToMinutes(b.start) < timeToMinutes(a.end);
}
function slotsByDay(slots) {
  const days = /* @__PURE__ */ new Map();
  for (const slot of slots) days.set(slot.day, [...days.get(slot.day) ?? [], slot]);
  return days;
}
function problemsInDay(day, slots) {
  const errors = [];
  slots.forEach((slot, slotIndex) => {
    const problem = problemInHours(slot.start, slot.end);
    if (problem) errors.push({ ...problem, day, slotIndex, severity: "error" });
    slots.slice(0, slotIndex).forEach((earlier) => {
      if (!slotsOverlap(earlier, slot)) return;
      errors.push({
        type: "overlap",
        day,
        slotIndex,
        message: `Solapamiento detectado: ${earlier.start}-${earlier.end} y ${slot.start}-${slot.end}`,
        severity: "error"
      });
    });
  });
  return errors;
}
function problemsInOverrides(overrides) {
  const errors = [];
  const seen = /* @__PURE__ */ new Set();
  for (const override of overrides) {
    const { date } = override;
    const problem = problemInOverride(override);
    if (problem) errors.push({ ...problem, date, severity: "error" });
    if (seen.has(date)) {
      errors.push({ type: "duplicate_date", date, message: `Fecha duplicada: ${date}`, severity: "error" });
    }
    seen.add(date);
  }
  return errors;
}
function validateAvailability(availability) {
  const weekly = [...slotsByDay(availability.weeklySchedule)].flatMap(([day, slots]) => problemsInDay(day, slots));
  return [...weekly, ...problemsInOverrides(availability.overrides), ...problemsInRules(availability.rules)];
}
function hasBlockingErrors(errors) {
  return errors.some((error) => error.severity === "error");
}
function findGaps(slots) {
  return [...slotsByDay(slots)].flatMap(([day, daySlots]) => {
    const sorted = [...daySlots].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
    return sorted.slice(1).flatMap((next, i) => {
      const previous = sorted[i];
      return isEndAfterStart(previous.end, next.start) ? [{ day, from: previous.end, to: next.start }] : [];
    });
  });
}

// src/availability/week.ts
var GAP_BEFORE_NEW_SLOT = 60;
var NEW_SLOT_LENGTH = 4 * 60;
var SHORTEST_NEW_SLOT = 30;
var LAST_MINUTE = MINUTES_PER_DAY - 1;
function groupByDay(weeklySchedule) {
  return Object.fromEntries(
    DAYS_OF_WEEK.map(({ value }) => {
      const slots = weeklySchedule.filter((slot) => slot.day === value).sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
      return [value, { isWorking: slots.length > 0, slots }];
    })
  );
}
function availabilityFromWeek(week, overrides, rules) {
  const weeklySchedule = Object.values(week).flatMap((day) => day.isWorking ? day.slots : []);
  return { version: AVAILABILITY_VERSION, weeklySchedule, overrides, rules };
}
function suggestNextSlot(day, existing) {
  const last = existing[existing.length - 1];
  if (!last) return { day, start: DEFAULT_WORK_START, end: DEFAULT_WORK_END };
  const start = timeToMinutes(last.end) + GAP_BEFORE_NEW_SLOT;
  const end = Math.min(start + NEW_SLOT_LENGTH, LAST_MINUTE);
  if (!(end - start >= SHORTEST_NEW_SLOT)) return null;
  return { day, start: minutesToTime(start), end: minutesToTime(end) };
}
function weeklyHours(availability) {
  const minutes = availability.weeklySchedule.reduce(
    (total, slot) => total + timeToMinutes(slot.end) - timeToMinutes(slot.start),
    0
  );
  return minutes / 60;
}
function workingDays(availability) {
  return [...new Set(availability.weeklySchedule.map((slot) => slot.day))].sort();
}

// src/availability/intervals.ts
function intervalsOverlap(a, b) {
  return a.start < b.end && b.start < a.end;
}
function mergeIntervals(intervals) {
  const merged = [];
  for (const interval of [...intervals].sort((a, b) => a.start - b.start)) {
    const last = merged[merged.length - 1];
    if (last && interval.start <= last.end) merged[merged.length - 1] = { ...last, end: Math.max(last.end, interval.end) };
    else merged.push(interval);
  }
  return merged;
}
function subtractInterval(intervals, cut) {
  return intervals.flatMap((interval) => {
    if (!intervalsOverlap(interval, cut)) return [interval];
    const before = cut.start > interval.start ? [{ ...interval, end: cut.start }] : [];
    const after = cut.end < interval.end ? [{ ...interval, start: cut.end }] : [];
    return [...before, ...after];
  });
}
function complementIntervals(intervals, bounds) {
  const gaps = [];
  let cursor = bounds.start;
  for (const { start, end } of mergeIntervals(intervals)) {
    if (start > cursor) gaps.push({ start: cursor, end: Math.min(start, bounds.end) });
    cursor = Math.max(cursor, end);
  }
  if (cursor < bounds.end) gaps.push({ start: cursor, end: bounds.end });
  return gaps.filter((gap) => gap.end > gap.start);
}
function findConflict(existing, candidate) {
  if (!(candidate.end > candidate.start)) throw new RangeError("An interval must end after it starts");
  return existing.find((interval) => intervalsOverlap(interval, candidate)) ?? null;
}

// src/availability/day.ts
var CLOCK_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/;
var END_OF_DAY_PATTERN = /^24:00(?::00)?$/;
var WHOLE_DAY = { start: 0, end: MINUTES_PER_DAY };
function clockToMinutes(time, role) {
  if (role === "end" && END_OF_DAY_PATTERN.test(time)) return MINUTES_PER_DAY;
  const match = CLOCK_PATTERN.exec(time);
  if (!match) throw new RangeError(`Invalid ${role} time: "${time}" (expected HH:mm)`);
  return Number(match[1]) * 60 + Number(match[2]);
}
function hoursForDate({ weeklySchedule, overrides }, date) {
  const dated = overrides.filter((override) => override.date === date);
  if (dated.length > 0) {
    const closed = dated.some((override) => override.fullDayClosed || !override.start || !override.end);
    const hours2 = closed ? [] : dated.map(({ start, end }) => ({ start, end }));
    return { date, source: "override", closed, hours: hours2, overrides: dated, slots: [] };
  }
  const weekday = dayOfWeek(date);
  const slots = weeklySchedule.filter((slot) => slot.day === weekday);
  const hours = slots.map(({ start, end }) => ({ start, end }));
  return { date, source: "weekly", closed: slots.length === 0, hours, overrides: [], slots };
}
function resolveDayWindows(hours, source = "weekly", spilloverFromPrev = []) {
  const windows = [];
  const spilloverNext = [];
  for (const entry of hours) {
    const start = clockToMinutes(entry.start, "start");
    const clockEnd = clockToMinutes(entry.end, "end");
    const end = clockEnd > start ? clockEnd : clockEnd + MINUTES_PER_DAY;
    windows.push({ start, end: Math.min(end, MINUTES_PER_DAY), source });
    if (end > MINUTES_PER_DAY) spilloverNext.push({ start: 0, end: end - MINUTES_PER_DAY });
  }
  for (const { start, end } of spilloverFromPrev) {
    const clipped = { start: Math.max(start, 0), end: Math.min(end, MINUTES_PER_DAY) };
    if (clipped.end > clipped.start) windows.push({ ...clipped, source: "spillover" });
  }
  const merged = mergeIntervals(windows);
  return {
    windows: merged,
    nonWorking: complementIntervals(merged, WHOLE_DAY),
    spilloverNext,
    mergesApplied: merged.length !== windows.length,
    totalMinutes: merged.reduce((total, window) => total + window.end - window.start, 0)
  };
}
function resolveDay(schedule, date, spilloverFromPrev = []) {
  const { source, closed, hours } = hoursForDate(schedule, date);
  if (source === "override" && closed) {
    return {
      date,
      windows: [],
      nonWorking: [WHOLE_DAY],
      spilloverNext: [],
      mergesApplied: false,
      totalMinutes: 0,
      fullDayOff: true
    };
  }
  const resolved = resolveDayWindows(hours, source, spilloverFromPrev);
  return { date, ...resolved, fullDayOff: resolved.windows.length === 0 };
}
function applyBreak(windows, { breakStart, breakEnd }) {
  if (!breakStart || !breakEnd || !isValidTime(breakStart) || !isValidTime(breakEnd)) return [...windows];
  if (!isEndAfterStart(breakStart, breakEnd)) return [...windows];
  return subtractInterval(windows, { start: timeToMinutes(breakStart), end: timeToMinutes(breakEnd) });
}
function isSchedulable({ weeklySchedule, overrides }, today) {
  if (weeklySchedule.some((slot) => timeToMinutes(slot.end) > timeToMinutes(slot.start))) return true;
  return overrides.some((o) => o.date >= today && !o.fullDayClosed && Boolean(o.start) && Boolean(o.end));
}

// src/availability/slots.ts
var EPOCH = "1970-01-01";
var MINUTES_PER_DAY2 = 24 * 60;
var SHORTEST_SLOT = 5;
function toLocalMinutes(date, minuteOfDay = 0) {
  return daysBetween(EPOCH, date) * MINUTES_PER_DAY2 + minuteOfDay;
}
function fromLocalMinutes(localMinutes) {
  const days = Math.floor(localMinutes / MINUTES_PER_DAY2);
  return { date: addDays(EPOCH, days), minute: localMinutes - days * MINUTES_PER_DAY2 };
}
function slotDuration(rules) {
  return Math.max(SHORTEST_SLOT, Math.trunc(rules.minSlotDuration ?? DEFAULT_RULES.minSlotDuration));
}
function slotBuffer(rules) {
  return Math.max(0, Math.trunc(rules.bufferBetweenAppointments ?? 0));
}
function hourlyCapacity(rules) {
  const { maxPatientsPerHour } = rules;
  return maxPatientsPerHour === void 0 || maxPatientsPerHour === null ? null : Math.max(1, Math.trunc(maxPatientsPerHour));
}
var hourOf = (localMinutes) => Math.floor(localMinutes / 60);
function generateSlots(availability, query) {
  const { rules } = availability;
  const { from, to, appointments = [], busy = [], notBefore = -Infinity } = query;
  const duration = slotDuration(rules);
  const buffer = slotBuffer(rules);
  const capacity = hourlyCapacity(rules);
  const bookedPerHour = /* @__PURE__ */ new Map();
  for (const { start } of appointments) bookedPerHour.set(hourOf(start), (bookedPerHour.get(hourOf(start)) ?? 0) + 1);
  const guarded = appointments.map(({ start, end }) => ({ start: start - buffer, end: end + buffer }));
  const slots = [];
  let spillover = resolveDay(availability, addDays(from, -1)).spilloverNext;
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const day = resolveDay(availability, date, spillover);
    const midnight = toLocalMinutes(date);
    for (const window of applyBreak(day.windows, rules)) {
      for (let start = window.start; start + duration <= window.end; start += duration + buffer) {
        const local = { start: midnight + start, end: midnight + start + duration };
        if (local.start < notBefore) continue;
        if (guarded.some((taken) => intervalsOverlap(local, taken))) continue;
        if (busy.some((taken) => intervalsOverlap(local, taken))) continue;
        if (capacity !== null && (bookedPerHour.get(hourOf(local.start)) ?? 0) >= capacity) continue;
        slots.push({ date, start, end: start + duration });
      }
    }
    spillover = day.spilloverNext;
  }
  return slots;
}
export {
  AVAILABILITY_TEMPLATES,
  AVAILABILITY_VERSION,
  COMMON_EXCEPTION_REASONS,
  DAYS_OF_WEEK,
  DEFAULT_BREAK_END,
  DEFAULT_BREAK_START,
  DEFAULT_CLINIC_ZONE,
  DEFAULT_RULES,
  DEFAULT_WORK_END,
  DEFAULT_WORK_START,
  MINUTES_PER_DAY,
  SLOT_DURATION_CHOICES,
  WEEKDAYS,
  WEEKEND,
  addDays,
  applyBreak,
  availabilityFromWeek,
  calendarDateIn,
  clinicZone,
  complementIntervals,
  dayOfWeek,
  daysBetween,
  emptyAvailability,
  findConflict,
  findGaps,
  formatCalendarDate,
  formatClinicDateTime,
  fromLocalMinutes,
  generateSlots,
  groupByDay,
  hasBlockingErrors,
  hourlyCapacity,
  hoursForDate,
  intervalsOverlap,
  isEndAfterStart,
  isSchedulable,
  isValidDate,
  isValidTime,
  mergeIntervals,
  minutesToTime,
  resolveDay,
  resolveDayWindows,
  slotBuffer,
  slotDuration,
  slotsOverlap,
  subtractInterval,
  suggestNextSlot,
  timeToMinutes,
  toCalendarDate,
  toLocalMinutes,
  validateAvailability,
  weeklyHours,
  workingDays
};
//# sourceMappingURL=index.js.map