"use client";
import { useMemo, useState } from "react";
import { DEFAULT_RULES, availabilityFromWeek, emptyAvailability, groupByDay, hasBlockingErrors, suggestNextSlot, validateAvailability } from "@free-intelligence/core/availability";
// src/calendar/availability/useAvailabilityForm.ts
const draftOf = (availability) => ({
	week: groupByDay(availability.weeklySchedule),
	overrides: availability.overrides,
	rules: availability.rules ?? { ...DEFAULT_RULES }
});
const byDate = (a, b) => a.date.localeCompare(b.date);
function useAvailabilityForm(initial) {
	const initialDraft = () => draftOf(initial ?? emptyAvailability());
	const [draft, setDraft] = useState(initialDraft);
	const [isDirty, setIsDirty] = useState(false);
	const availability = useMemo(() => availabilityFromWeek(draft.week, draft.overrides, draft.rules), [draft]);
	const errors = useMemo(() => validateAvailability(availability), [availability]);
	const edit = (change) => {
		setDraft((current) => ({
			...current,
			...change(current)
		}));
		setIsDirty(true);
	};
	const editDay = (day, change) => edit(({ week }) => ({ week: {
		...week,
		[day]: change(week[day] ?? {
			isWorking: false,
			slots: []
		})
	} }));
	return {
		...draft,
		availability,
		errors,
		isValid: !hasBlockingErrors(errors),
		isDirty,
		setDayWorking: (day, isWorking) => editDay(day, ({ slots }) => {
			const first = isWorking && slots.length === 0 ? suggestNextSlot(day, []) : null;
			return {
				isWorking,
				slots: first ? [first] : slots
			};
		}),
		addSlot: (day) => editDay(day, (schedule) => {
			const next = suggestNextSlot(day, schedule.slots);
			return next ? {
				isWorking: true,
				slots: [...schedule.slots, next]
			} : schedule;
		}),
		removeSlot: (day, index) => editDay(day, ({ slots }) => {
			const remaining = slots.filter((_, i) => i !== index);
			return {
				isWorking: remaining.length > 0,
				slots: remaining
			};
		}),
		updateSlot: (day, index, changes) => editDay(day, (schedule) => ({
			...schedule,
			slots: schedule.slots.map((slot, i) => i === index ? {
				...slot,
				...changes
			} : slot)
		})),
		addOverride: (override) => edit(({ overrides }) => overrides.some(({ date }) => date === override.date) ? {} : { overrides: [...overrides, override].toSorted(byDate) }),
		removeOverride: (date) => edit(({ overrides }) => ({ overrides: overrides.filter((o) => o.date !== date) })),
		updateOverride: (date, changes) => edit(({ overrides }) => ({ overrides: overrides.map((o) => o.date === date ? {
			...o,
			...changes
		} : o) })),
		updateRules: (changes) => edit(({ rules }) => ({ rules: {
			...rules,
			...changes
		} })),
		applyWeek: (weeklySchedule) => edit(() => ({ week: groupByDay(weeklySchedule) })),
		reset: () => {
			setDraft(initialDraft());
			setIsDirty(false);
		}
	};
}
export { useAvailabilityForm };

//# sourceMappingURL=useAvailabilityForm.js.map