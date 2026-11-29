import { describe, expect, it } from 'vitest';
import {
  addDays,
  applyBreak,
  complementIntervals,
  dayOfWeek,
  daysBetween,
  findConflict,
  fromLocalMinutes,
  generateSlots,
  hourlyCapacity,
  hoursForDate,
  intervalsOverlap,
  isSchedulable,
  mergeIntervals,
  resolveDay,
  resolveDayWindows,
  slotBuffer,
  slotDuration,
  subtractInterval,
  toLocalMinutes,
  type DoctorAvailability,
} from './index';

const availability = (changes: Partial<DoctorAvailability>): DoctorAvailability => ({
  version: 1,
  weeklySchedule: [],
  overrides: [],
  rules: {},
  ...changes,
});
const MONDAY = '2025-01-06';
const at = (date: string, time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return toLocalMinutes(date, hours * 60 + minutes);
};
const starts = (slots: { start: number }[]) => slots.map(({ start }) => start);

describe('calendar dates', () => {
  it('moves across months and years, and counts weekdays from Sunday', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(daysBetween('2026-11-25', '2026-12-10')).toBe(15);
    expect(dayOfWeek(MONDAY)).toBe(1);
    expect(dayOfWeek('2025-01-05')).toBe(0);
  });

  it('rejects a date that does not exist', () => {
    expect(() => addDays('2026-02-30', 1)).toThrow(RangeError);
  });
});

describe('intervals', () => {
  it('overlap when they share time, not when they only touch', () => {
    expect(intervalsOverlap({ start: 0, end: 10 }, { start: 9, end: 20 })).toBe(true);
    expect(intervalsOverlap({ start: 0, end: 10 }, { start: 10, end: 20 })).toBe(false);
  });

  it('merge overlapping and touching ones, in order', () => {
    expect(
      mergeIntervals([
        { start: 600, end: 720 },
        { start: 300, end: 400 },
        { start: 400, end: 500 },
        { start: 450, end: 480 },
      ]),
    ).toEqual([
      { start: 300, end: 500 },
      { start: 600, end: 720 },
    ]);
  });

  it('subtract a cut from the middle, an edge, or nothing', () => {
    const windows = [{ start: 540, end: 1080 }];
    expect(subtractInterval(windows, { start: 780, end: 840 })).toEqual([
      { start: 540, end: 780 },
      { start: 840, end: 1080 },
    ]);
    expect(subtractInterval(windows, { start: 500, end: 600 })).toEqual([{ start: 600, end: 1080 }]);
    expect(subtractInterval(windows, { start: 0, end: 1440 })).toEqual([]);
    expect(subtractInterval(windows, { start: 1080, end: 1100 })).toEqual(windows);
  });

  it('complement inside bounds', () => {
    expect(complementIntervals([{ start: 540, end: 1020 }], { start: 0, end: 1440 })).toEqual([
      { start: 0, end: 540 },
      { start: 1020, end: 1440 },
    ]);
    expect(complementIntervals([], { start: 0, end: 1440 })).toEqual([{ start: 0, end: 1440 }]);
    expect(complementIntervals([{ start: 0, end: 1440 }], { start: 0, end: 1440 })).toEqual([]);
  });

  it('find the first conflict, and reject an interval that does not advance', () => {
    const existing = [
      { start: 0, end: 30, id: 7 },
      { start: 60, end: 90, id: 9 },
    ];
    expect(findConflict(existing, { start: 80, end: 100 })).toEqual({ start: 60, end: 90, id: 9 });
    expect(findConflict(existing, { start: 30, end: 60 })).toBeNull();
    expect(() => findConflict(existing, { start: 10, end: 10 })).toThrow(RangeError);
  });
});

describe('hoursForDate', () => {
  const schedule = availability({
    weeklySchedule: [
      { day: 1, start: '09:00', end: '13:00', label: 'Morning' },
      { day: 1, start: '16:00', end: '20:00' },
    ],
    overrides: [
      { date: '2025-01-13', fullDayClosed: true, reason: 'Congress' },
      { date: '2025-01-20', fullDayClosed: false, start: '10:00', end: '11:00' },
      { date: '2025-01-27', fullDayClosed: false },
    ],
  });

  it('uses the weekly slots of that weekday', () => {
    expect(hoursForDate(schedule, MONDAY)).toMatchObject({
      source: 'weekly',
      closed: false,
      hours: [
        { start: '09:00', end: '13:00' },
        { start: '16:00', end: '20:00' },
      ],
    });
    expect(hoursForDate(schedule, MONDAY).slots[0].label).toBe('Morning');
    expect(hoursForDate(schedule, '2025-01-07')).toMatchObject({ source: 'weekly', closed: true, hours: [] });
  });

  it('lets an override replace the weekly pattern on its date', () => {
    expect(hoursForDate(schedule, '2025-01-13')).toMatchObject({ source: 'override', closed: true, hours: [] });
    expect(hoursForDate(schedule, '2025-01-13').overrides[0].reason).toBe('Congress');
    expect(hoursForDate(schedule, '2025-01-20')).toMatchObject({
      source: 'override',
      closed: false,
      hours: [{ start: '10:00', end: '11:00' }],
    });
  });

  it('treats an override without hours as a closed day', () => {
    expect(hoursForDate(schedule, '2025-01-27')).toMatchObject({ source: 'override', closed: true, hours: [] });
  });
});

describe('resolveDay', () => {
  it('merges overlapping or touching weekly slots into canonical windows', () => {
    const result = resolveDay(
      availability({
        weeklySchedule: [
          { day: 1, start: '09:00', end: '13:00' },
          { day: 1, start: '13:00', end: '17:00' },
        ],
      }),
      MONDAY,
    );
    expect(result.mergesApplied).toBe(true);
    expect(result.windows).toEqual([{ start: 540, end: 1020, source: 'weekly' }]);
    expect(result.totalMinutes).toBe(8 * 60);
    expect(result.nonWorking).toHaveLength(2);
    expect(result.fullDayOff).toBe(false);
  });

  it('returns a full day off when the date override is closed', () => {
    const result = resolveDay(
      availability({
        weeklySchedule: [{ day: 2, start: '08:00', end: '16:00' }],
        overrides: [{ date: '2025-01-07', fullDayClosed: true }],
      }),
      '2025-01-07',
    );
    expect(result.fullDayOff).toBe(true);
    expect(result.windows).toEqual([]);
    expect(result.nonWorking).toEqual([{ start: 0, end: 1440 }]);
  });

  it('is a full day off on a weekday without slots', () => {
    expect(resolveDay(availability({ weeklySchedule: [{ day: 1, start: '09:00', end: '13:00' }] }), '2025-01-07')).toMatchObject({
      fullDayOff: true,
      windows: [],
      totalMinutes: 0,
    });
  });

  it('carries a cross-midnight shift into the next day, even when that day has no slots', () => {
    const night = availability({ weeklySchedule: [{ day: 3, start: '22:00', end: '02:00' }] });
    const wednesday = resolveDay(night, '2025-01-08');
    expect(wednesday.windows).toEqual([{ start: 1320, end: 1440, source: 'weekly' }]);
    expect(wednesday.spilloverNext).toEqual([{ start: 0, end: 120 }]);

    const thursday = resolveDay(night, '2025-01-09', wednesday.spilloverNext);
    expect(thursday.windows).toEqual([{ start: 0, end: 120, source: 'spillover' }]);
    expect(thursday.fullDayOff).toBe(false);
  });

  it('drops the spillover when an override closes the next day', () => {
    const night = availability({
      weeklySchedule: [{ day: 3, start: '22:00', end: '02:00' }],
      overrides: [{ date: '2025-01-09', fullDayClosed: true }],
    });
    const thursday = resolveDay(night, '2025-01-09', resolveDay(night, '2025-01-08').spilloverNext);
    expect(thursday.fullDayOff).toBe(true);
  });

  it('reads 24:00 as the end of the day and seconds as their minute', () => {
    expect(resolveDayWindows([{ start: '18:00:00', end: '24:00' }]).windows).toEqual([
      { start: 1080, end: 1440, source: 'weekly' },
    ]);
    expect(resolveDayWindows([{ start: '18:00', end: '24:00' }]).spilloverNext).toEqual([]);
  });

  it('rejects hours it cannot read', () => {
    expect(() => resolveDayWindows([{ start: '24:00', end: '02:00' }])).toThrow(RangeError);
    expect(() => resolveDayWindows([{ start: '9', end: '13:00' }])).toThrow(RangeError);
    expect(() => resolveDayWindows([{ start: '09:00', end: '' }])).toThrow(RangeError);
  });
});

describe('applyBreak', () => {
  const windows = [{ start: 540, end: 1080 }];

  it('takes the break out of the windows', () => {
    expect(applyBreak(windows, { breakStart: '13:00', breakEnd: '14:00' })).toEqual([
      { start: 540, end: 780 },
      { start: 840, end: 1080 },
    ]);
  });

  it('ignores a break that is incomplete, unreadable or inverted', () => {
    expect(applyBreak(windows, { breakStart: '13:00' })).toEqual(windows);
    expect(applyBreak(windows, { breakStart: '13:00', breakEnd: '25:00' })).toEqual(windows);
    expect(applyBreak(windows, { breakStart: '14:00', breakEnd: '13:00' })).toEqual(windows);
  });
});

describe('isSchedulable', () => {
  it('needs weekly hours, or a dated opening from today on', () => {
    expect(isSchedulable(availability({}), MONDAY)).toBe(false);
    expect(isSchedulable(availability({ weeklySchedule: [{ day: 1, start: '09:00', end: '13:00' }] }), MONDAY)).toBe(true);
    expect(isSchedulable(availability({ weeklySchedule: [{ day: 1, start: '13:00', end: '09:00' }] }), MONDAY)).toBe(false);
    const dated = (date: string) => availability({ overrides: [{ date, fullDayClosed: false, start: '10:00', end: '11:00' }] });
    expect(isSchedulable(dated(MONDAY), MONDAY)).toBe(true);
    expect(isSchedulable(dated('2025-01-05'), MONDAY)).toBe(false);
    expect(isSchedulable(availability({ overrides: [{ date: MONDAY, fullDayClosed: true }] }), MONDAY)).toBe(false);
  });
});

describe('slot rules', () => {
  it('fall back to safe values', () => {
    expect(slotDuration({})).toBe(15);
    expect(slotDuration({ minSlotDuration: 2 })).toBe(5);
    expect(slotBuffer({})).toBe(0);
    expect(slotBuffer({ bufferBetweenAppointments: -5 })).toBe(0);
    expect(hourlyCapacity({})).toBeNull();
    expect(hourlyCapacity({ maxPatientsPerHour: 0 })).toBe(1);
  });

  it('convert a date and minute to local minutes and back', () => {
    expect(toLocalMinutes('1970-01-02', 30)).toBe(1470);
    expect(fromLocalMinutes(at(MONDAY, '09:30'))).toEqual({ date: MONDAY, minute: 570 });
  });
});

describe('generateSlots', () => {
  const morning = availability({
    weeklySchedule: [{ day: 1, start: '09:00', end: '11:00' }],
    rules: { minSlotDuration: 30 },
  });
  const day = { from: MONDAY, to: MONDAY };

  it('steps through each window by the slot duration', () => {
    expect(generateSlots(morning, day)).toEqual([
      { date: MONDAY, start: 540, end: 570 },
      { date: MONDAY, start: 570, end: 600 },
      { date: MONDAY, start: 600, end: 630 },
      { date: MONDAY, start: 630, end: 660 },
    ]);
  });

  it('covers every date of the range and skips days off', () => {
    const slots = generateSlots(morning, { from: '2025-01-05', to: '2025-01-13' });
    expect([...new Set(slots.map((slot) => slot.date))]).toEqual([MONDAY, '2025-01-13']);
    expect(generateSlots(morning, { from: '2025-01-13', to: MONDAY })).toEqual([]);
  });

  it('leaves the buffer between slots and around appointments', () => {
    const buffered = availability({ ...morning, rules: { minSlotDuration: 30, bufferBetweenAppointments: 10 } });
    expect(starts(generateSlots(buffered, day))).toEqual([540, 580, 620]);
    const appointments = [{ start: at(MONDAY, '09:40'), end: at(MONDAY, '10:10') }];
    expect(starts(generateSlots(buffered, { ...day, appointments }))).toEqual([540, 620]);
  });

  it('skips what overlaps an appointment or busy time, without buffer for busy time', () => {
    const appointments = [{ start: at(MONDAY, '09:30'), end: at(MONDAY, '10:00') }];
    expect(starts(generateSlots(morning, { ...day, appointments }))).toEqual([540, 600, 630]);
    const busy = [{ start: at(MONDAY, '10:15'), end: at(MONDAY, '10:20') }];
    expect(starts(generateSlots(morning, { ...day, busy }))).toEqual([540, 570, 630]);
  });

  it('offers nothing before notBefore', () => {
    expect(starts(generateSlots(morning, { ...day, notBefore: at(MONDAY, '09:45') }))).toEqual([600, 630]);
  });

  it('closes an hour that already holds its limit of appointments', () => {
    const capped = availability({ ...morning, rules: { minSlotDuration: 15, maxPatientsPerHour: 2 } });
    const appointments = [
      { start: at(MONDAY, '09:00'), end: at(MONDAY, '09:15') },
      { start: at(MONDAY, '09:15'), end: at(MONDAY, '09:30') },
    ];
    expect(starts(generateSlots(capped, { ...day, appointments }))).toEqual([600, 615, 630, 645]);
  });

  it('takes out the break and honours overrides', () => {
    const withBreak = availability({
      weeklySchedule: [{ day: 1, start: '12:00', end: '15:00' }],
      overrides: [
        { date: '2025-01-13', fullDayClosed: true },
        { date: '2025-01-20', fullDayClosed: false, start: '08:00', end: '09:00' },
      ],
      rules: { minSlotDuration: 60, breakStart: '13:00', breakEnd: '14:00' },
    });
    expect(starts(generateSlots(withBreak, day))).toEqual([720, 840]);
    expect(generateSlots(withBreak, { from: '2025-01-13', to: '2025-01-13' })).toEqual([]);
    expect(starts(generateSlots(withBreak, { from: '2025-01-20', to: '2025-01-20' }))).toEqual([480]);
  });

  it('offers the hours a night shift spills into the next morning', () => {
    const night = availability({
      weeklySchedule: [{ day: 3, start: '23:00', end: '01:00' }],
      rules: { minSlotDuration: 60 },
    });
    expect(generateSlots(night, { from: '2025-01-09', to: '2025-01-09' })).toEqual([{ date: '2025-01-09', start: 0, end: 60 }]);
  });
});
