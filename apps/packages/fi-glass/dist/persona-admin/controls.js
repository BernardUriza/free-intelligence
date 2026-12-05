"use client";
import { AlertCircle } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/persona-admin/controls.tsx
function FieldLabel({ htmlFor, required, icon: Icon, children }) {
	return /* @__PURE__ */ jsxs("label", {
		className: "fi-persona-label",
		htmlFor,
		children: [
			Icon ? /* @__PURE__ */ jsx(Icon, {
				size: 14,
				"aria-hidden": "true"
			}) : null,
			children,
			required ? /* @__PURE__ */ jsx("span", {
				className: "fi-persona-required",
				children: "*"
			}) : null
		]
	});
}
function FieldError({ id, error }) {
	if (!error) return null;
	return /* @__PURE__ */ jsxs("p", {
		id,
		className: "fi-persona-error",
		role: "alert",
		children: [/* @__PURE__ */ jsx(AlertCircle, {
			size: 12,
			"aria-hidden": "true"
		}), error]
	});
}
function OptionSelect({ id, value, options, onChange, disabled, emptyLabel, ariaInvalid }) {
	const all = value === "" || options.some((o) => o.value === value) ? [...options] : [{
		value,
		label: value
	}, ...options];
	const ungrouped = all.filter((o) => !o.group);
	const groups = [...new Set(all.filter((o) => o.group).map((o) => o.group))];
	return /* @__PURE__ */ jsxs("select", {
		id,
		className: "fi-persona-input",
		value,
		onChange: (e) => onChange(e.target.value),
		disabled,
		"aria-invalid": ariaInvalid || void 0,
		children: [
			emptyLabel !== void 0 ? /* @__PURE__ */ jsx("option", {
				value: "",
				children: emptyLabel
			}) : null,
			ungrouped.map((o) => /* @__PURE__ */ jsx("option", {
				value: o.value,
				children: o.label
			}, o.value)),
			groups.map((group) => /* @__PURE__ */ jsx("optgroup", {
				label: group,
				children: all.filter((o) => o.group === group).map((o) => /* @__PURE__ */ jsx("option", {
					value: o.value,
					children: o.label
				}, `${group}-${o.value}`))
			}, group))
		]
	});
}
export { FieldError, FieldLabel, OptionSelect };

//# sourceMappingURL=controls.js.map