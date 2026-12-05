"use client";
import { useId } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/calendar/availability/controls.tsx
function Action({ tone = "default", ...button }) {
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		className: "fi-availability-action",
		"data-tone": tone,
		...button
	});
}
function Switch({ checked, label, onChange, disabled }) {
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		role: "switch",
		className: "fi-availability-switch",
		"aria-checked": checked,
		"aria-label": label,
		disabled,
		onClick: () => onChange(!checked)
	});
}
function Chip({ selected, onSelect, disabled, children }) {
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		className: "fi-availability-chip",
		"aria-pressed": selected,
		disabled,
		onClick: onSelect,
		children
	});
}
function TimeRange({ label, start, end, onChange, error, disabled }) {
	const errorId = useId();
	const shared = {
		type: "time",
		className: "fi-availability-field",
		disabled,
		"aria-invalid": Boolean(error),
		"aria-describedby": error ? errorId : void 0
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "fi-availability-range",
		children: [
			/* @__PURE__ */ jsx("input", {
				...shared,
				"aria-label": `${label}, inicio`,
				value: start,
				onChange: (e) => onChange({ start: e.target.value })
			}),
			/* @__PURE__ */ jsx("span", {
				className: "fi-availability-range-dash",
				"aria-hidden": "true",
				children: "—"
			}),
			/* @__PURE__ */ jsx("input", {
				...shared,
				"aria-label": `${label}, fin`,
				value: end,
				onChange: (e) => onChange({ end: e.target.value })
			}),
			error && /* @__PURE__ */ jsx(ErrorNote, {
				id: errorId,
				children: error
			})
		]
	});
}
function NumberField({ label, value, onChange, ...input }) {
	return /* @__PURE__ */ jsxs("label", {
		className: "fi-availability-labeled",
		children: [label, /* @__PURE__ */ jsx("input", {
			type: "number",
			className: "fi-availability-field",
			value: value ?? "",
			onChange: (e) => onChange(e.target.value === "" ? void 0 : Number(e.target.value)),
			...input
		})]
	});
}
function ErrorNote({ id, children }) {
	return /* @__PURE__ */ jsx("p", {
		id,
		className: "fi-availability-error",
		role: "alert",
		children
	});
}
function TabHeading({ title, children }) {
	return /* @__PURE__ */ jsxs("header", {
		className: "fi-availability-heading",
		children: [/* @__PURE__ */ jsx("h3", {
			className: "fi-availability-title",
			children: title
		}), /* @__PURE__ */ jsx("p", {
			className: "fi-availability-hint",
			children
		})]
	});
}
function EmptyState({ title, children }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "fi-availability-empty",
		children: [/* @__PURE__ */ jsx("p", { children: title }), /* @__PURE__ */ jsx("p", {
			className: "fi-availability-hint",
			children
		})]
	});
}
export { Action, Chip, EmptyState, ErrorNote, NumberField, Switch, TabHeading, TimeRange };

//# sourceMappingURL=controls.js.map