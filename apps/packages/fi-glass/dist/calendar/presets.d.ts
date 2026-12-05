/** The stretch of the day a calendar shows, and how finely it is ruled. */
export declare const CALENDAR_HOURS: {
  business: {
    slotMinTime: string;
    slotMaxTime: string;
    slotDuration: string;
    slotLabelInterval: string;
  };
  extended: {
    slotMinTime: string;
    slotMaxTime: string;
    slotDuration: string;
    slotLabelInterval: string;
  };
  compact: {
    slotMinTime: string;
    slotMaxTime: string;
    slotDuration: string;
    slotLabelInterval: string;
  };
  clinic: {
    slotMinTime: string;
    slotMaxTime: string;
    slotDuration: string;
    slotLabelInterval: string;
  };
};
export type CalendarHours = keyof typeof CALENDAR_HOURS;
export declare const CALENDAR_DEFAULTS: {
  initialView: string;
  locale: string;
  headerToolbar: false;
  height: number;
  allDaySlot: false;
  nowIndicator: true;
  eventDisplay: string;
  displayEventEnd: false;
  eventTimeFormat: {
    hour: "2-digit";
    minute: "2-digit";
    hour12: false;
  };
  slotLabelFormat: {
    hour: "numeric";
    minute: "2-digit";
    hour12: false;
  };
  dayHeaderFormat: {
    weekday: "short";
    day: "numeric";
    month: "short";
  };
  views: {
    dayGridMonth: {
      dayHeaderFormat: {
        weekday: "short";
      };
    };
  };
};