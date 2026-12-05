"use client";
import { DEFAULT_BREAK_END, DEFAULT_BREAK_START, SLOT_DURATION_CHOICES } from "@free-intelligence/core/availability";
import { Chip, ErrorNote, NumberField, Switch, TabHeading, TimeRange } from "./controls.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/calendar/availability/RulesTab.tsx
function RulesTab({ form, disabled }) {
	const { rules, updateRules } = form;
	const hasBreak = rules.breakStart !== void 0 && rules.breakEnd !== void 0;
	const ruleErrors = form.errors.filter((error) => error.day === void 0 && error.date === void 0);
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx(TabHeading, {
			title: "Reglas de agenda",
			children: "Descanso diario, capacidad y duración de las citas."
		}),
		/* @__PURE__ */ jsxs("section", {
			className: "fi-availability-card",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "fi-availability-row",
				children: [/* @__PURE__ */ jsx("span", {
					className: "fi-availability-day-name",
					children: "Descanso diario"
				}), /* @__PURE__ */ jsx(Switch, {
					checked: hasBreak,
					label: "Descanso diario",
					onChange: (on) => updateRules({
						breakStart: on ? DEFAULT_BREAK_START : void 0,
						breakEnd: on ? DEFAULT_BREAK_END : void 0
					}),
					disabled
				})]
			}), hasBreak && /* @__PURE__ */ jsx(TimeRange, {
				label: "Descanso",
				start: rules.breakStart ?? "",
				end: rules.breakEnd ?? "",
				onChange: ({ start = rules.breakStart, end = rules.breakEnd }) => updateRules({
					breakStart: start,
					breakEnd: end
				}),
				disabled
			})]
		}),
		/* @__PURE__ */ jsxs("section", {
			className: "fi-availability-card",
			children: [/* @__PURE__ */ jsx("span", {
				className: "fi-availability-day-name",
				children: "Capacidad"
			}), /* @__PURE__ */ jsxs("div", {
				className: "fi-availability-columns",
				children: [/* @__PURE__ */ jsx(NumberField, {
					label: "Máx. pacientes por hora",
					min: 1,
					max: 20,
					placeholder: "Sin límite",
					value: rules.maxPatientsPerHour,
					onChange: (maxPatientsPerHour) => updateRules({ maxPatientsPerHour }),
					disabled
				}), /* @__PURE__ */ jsx(NumberField, {
					label: "Minutos entre citas",
					min: 0,
					max: 60,
					step: 5,
					placeholder: "0",
					value: rules.bufferBetweenAppointments,
					onChange: (bufferBetweenAppointments) => updateRules({ bufferBetweenAppointments }),
					disabled
				})]
			})]
		}),
		/* @__PURE__ */ jsxs("section", {
			className: "fi-availability-card",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "fi-availability-day-name",
					children: "Duración de la cita"
				}),
				/* @__PURE__ */ jsx("div", {
					className: "fi-availability-chips",
					children: SLOT_DURATION_CHOICES.map((minutes) => /* @__PURE__ */ jsxs(Chip, {
						selected: rules.minSlotDuration === minutes,
						onSelect: () => updateRules({ minSlotDuration: minutes }),
						disabled,
						children: [minutes, " min"]
					}, minutes))
				}),
				/* @__PURE__ */ jsx(NumberField, {
					label: "Otra duración (minutos)",
					min: 5,
					max: 120,
					step: 5,
					value: rules.minSlotDuration,
					onChange: (minSlotDuration) => updateRules({ minSlotDuration }),
					disabled
				})
			]
		}),
		ruleErrors.map(({ message }) => /* @__PURE__ */ jsx(ErrorNote, { children: message }, message))
	] });
}
export { RulesTab };

//# sourceMappingURL=RulesTab.js.map