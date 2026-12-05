import { Ref } from "react";
import { CalendarOptions } from "@fullcalendar/core";
import FullCalendar from "@fullcalendar/react";
import { CalendarHours } from "./presets.js";
export type FiCalendarHandle = FullCalendar;
/** Every FullCalendar option passes through and wins over the house default. */
export interface FiCalendarProps extends CalendarOptions {
  hours?: CalendarHours;
  /** An IANA zone whose clock events and the now line follow; dates handed back are that wall clock read as UTC, so pass them through `fromWallClock`. */
  zone?: string;
  /** `inherit` takes the tokens of the surface around it. */
  theme?: 'dark' | 'light' | 'inherit';
  className?: string;
  ref?: Ref<FiCalendarHandle>;
}
export declare function FiCalendar({ hours, theme, zone, className, ref, ...options }: FiCalendarProps): import("react").JSX.Element;