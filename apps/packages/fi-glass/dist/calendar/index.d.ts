/**
 * fi-glass/calendar: the week/day/month calendar and the availability editor.
 * FullCalendar 6 is an optional peer; import `fi-glass/calendar.css` once and re-tint with `--fi-calendar-*`.
 */
import { FiCalendar, FiCalendarHandle, FiCalendarProps } from "./FiCalendar.js";
import { CALENDAR_DEFAULTS, CALENDAR_HOURS, CalendarHours } from "./presets.js";
import { fromWallClock, wallClock } from "./wallClock.js";
import { CalendarNavigation, UseCalendarNavigationResult, useCalendarNavigation } from "./useCalendarNavigation.js";
import { AvailabilityEventKind, AvailabilityEventsOptions, BusinessHours, availabilityEvents, businessHours, closedDayEvent } from "./availabilityEvents.js";
import { AvailabilityEditor, AvailabilityEditorProps, AvailabilityTab } from "./availability/AvailabilityEditor.js";
import { AvailabilityForm, useAvailabilityForm } from "./availability/useAvailabilityForm.js";
export { AvailabilityEditor, type AvailabilityEditorProps, type AvailabilityEventKind, type AvailabilityEventsOptions, type AvailabilityForm, type AvailabilityTab, type BusinessHours, CALENDAR_DEFAULTS, CALENDAR_HOURS, type CalendarHours, type CalendarNavigation, FiCalendar, type FiCalendarHandle, type FiCalendarProps, type UseCalendarNavigationResult, availabilityEvents, businessHours, closedDayEvent, fromWallClock, useAvailabilityForm, useCalendarNavigation, wallClock };