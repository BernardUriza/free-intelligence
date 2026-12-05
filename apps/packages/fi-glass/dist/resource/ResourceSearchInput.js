"use client";
import { FI_SEARCH_CLASS, useResourceStyle } from "./resourceStyle.js";
import { jsx } from "react/jsx-runtime";
// src/resource/ResourceSearchInput.tsx
function ResourceSearchInput({ value, onChange, placeholder, ariaLabel, className }) {
	useResourceStyle();
	return /* @__PURE__ */ jsx("input", {
		type: "search",
		className: className ? `${FI_SEARCH_CLASS} ${className}` : FI_SEARCH_CLASS,
		value,
		placeholder,
		"aria-label": ariaLabel,
		onChange: (e) => onChange(e.target.value)
	});
}
/**
* Case- and accent-insensitive substring match over the fields a consumer names.
*
* Accent folding is not a nicety here: typing "papeleria" must find "Papelería",
* and a Spanish-speaking user on a phone keyboard routinely omits the accent.
* An empty query matches everything rather than nothing.
*/
function filterByQuery(items, query, fields) {
	const needle = fold(query);
	if (!needle) return items;
	return items.filter((item) => fields(item).some((field) => fold(field ?? "").includes(needle)));
}
function fold(value) {
	return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
export { ResourceSearchInput, filterByQuery };

//# sourceMappingURL=ResourceSearchInput.js.map