"use client";
import { useMemo, useRef } from "react";
// src/calendar/useCalendarNavigation.ts
function useCalendarNavigation() {
	const calendarRef = useRef(null);
	return {
		calendarRef,
		navigation: useMemo(() => {
			const api = () => calendarRef.current?.getApi();
			return {
				goToNext: () => api()?.next(),
				goToPrev: () => api()?.prev(),
				goToToday: () => api()?.today(),
				goToDate: (date) => api()?.gotoDate(date)
			};
		}, [])
	};
}
export { useCalendarNavigation };

//# sourceMappingURL=useCalendarNavigation.js.map