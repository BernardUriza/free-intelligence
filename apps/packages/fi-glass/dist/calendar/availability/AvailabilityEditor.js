"use client";
import { useId, useState } from "react";
import { ExceptionsTab } from "./ExceptionsTab.js";
import { PreviewTab } from "./PreviewTab.js";
import { RulesTab } from "./RulesTab.js";
import { TemplatesTab } from "./TemplatesTab.js";
import { WeeklyTab } from "./WeeklyTab.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/calendar/availability/AvailabilityEditor.tsx
const TABS = {
	weekly: {
		label: "Semanal",
		Panel: WeeklyTab
	},
	exceptions: {
		label: "Excepciones",
		Panel: ExceptionsTab
	},
	rules: {
		label: "Reglas",
		Panel: RulesTab
	},
	templates: {
		label: "Plantillas",
		Panel: TemplatesTab
	},
	preview: {
		label: "Vista previa",
		Panel: PreviewTab
	}
};
const ALL_TABS = Object.keys(TABS);
const ARROW_STEP = {
	ArrowRight: 1,
	ArrowLeft: -1
};
function AvailabilityEditor({ form, disabled, zone, tabs = ALL_TABS, theme = "dark" }) {
	const [active, setActive] = useState(tabs[0] ?? "weekly");
	const id = useId();
	const tabId = (tab) => `${id}-${tab}`;
	const { Panel } = TABS[active];
	const moveWithArrows = (event) => {
		const step = ARROW_STEP[event.key];
		const next = step ? tabs[(tabs.indexOf(active) + step + tabs.length) % tabs.length] : void 0;
		if (!next) return;
		event.preventDefault();
		setActive(next);
		document.getElementById(tabId(next))?.focus();
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "fi-availability",
		"data-theme": theme,
		children: [/* @__PURE__ */ jsx("div", {
			className: "fi-availability-tabs",
			role: "tablist",
			onKeyDown: moveWithArrows,
			children: tabs.map((tab) => /* @__PURE__ */ jsx("button", {
				id: tabId(tab),
				type: "button",
				role: "tab",
				className: "fi-availability-tab",
				"aria-selected": tab === active,
				"aria-controls": `${id}-panel`,
				tabIndex: tab === active ? 0 : -1,
				onClick: () => setActive(tab),
				children: TABS[tab].label
			}, tab))
		}), /* @__PURE__ */ jsx("div", {
			id: `${id}-panel`,
			className: "fi-availability-panel",
			role: "tabpanel",
			"aria-labelledby": tabId(active),
			children: /* @__PURE__ */ jsx(Panel, {
				form,
				disabled,
				zone
			})
		})]
	});
}
export { AvailabilityEditor };

//# sourceMappingURL=AvailabilityEditor.js.map