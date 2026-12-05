"use client";
import { FI_METER_CLASS, FI_METER_LABEL_CLASS, useResourceStyle } from "./resourceStyle.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/resource/CapacityMeter.tsx
function CapacityMeter({ used, max, label, className }) {
	useResourceStyle();
	const percent = max != null ? clamp(max === 0 ? 100 : used / max * 100) : null;
	return /* @__PURE__ */ jsxs("div", {
		className: className ? `${FI_METER_CLASS} ${className}` : FI_METER_CLASS,
		children: [percent != null && /* @__PURE__ */ jsx("div", {
			className: "fi-capacity-meter-track",
			role: "progressbar",
			"aria-valuenow": Math.round(percent),
			"aria-valuemin": 0,
			"aria-valuemax": 100,
			children: /* @__PURE__ */ jsx("div", {
				className: "fi-capacity-meter-fill",
				style: { width: `${percent}%` }
			})
		}), /* @__PURE__ */ jsx("span", {
			className: FI_METER_LABEL_CLASS,
			children: label(percent)
		})]
	});
}
function clamp(value) {
	if (!Number.isFinite(value) || value < 0) return 0;
	return value > 100 ? 100 : value;
}
export { CapacityMeter };

//# sourceMappingURL=CapacityMeter.js.map