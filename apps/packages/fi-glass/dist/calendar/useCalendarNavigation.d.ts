import { RefObject } from "react";
import { FiCalendarHandle } from "./FiCalendar.js";
export interface CalendarNavigation {
  goToNext: () => void;
  goToPrev: () => void;
  goToToday: () => void;
  goToDate: (date: Date) => void;
}
export interface UseCalendarNavigationResult {
  calendarRef: RefObject<FiCalendarHandle | null>;
  navigation: CalendarNavigation;
}
export declare function useCalendarNavigation(): UseCalendarNavigationResult;