"use client";
import { jsx } from "react/jsx-runtime";
// src/voice/AudioVisualizer.tsx
const MIN_BAR_PCT = 4;
/** Clamp to [0,1] and drop non-finite values to 0. Pure + exported for tests. */
function normalizeLevels(levels) {
	return levels.map((v) => !Number.isFinite(v) ? 0 : v < 0 ? 0 : v > 1 ? 1 : v);
}
/**
* Resample an array to exactly `count` points by nearest-index sampling. Pure +
* exported so the resampling rule is unit-tested. Returns zeros for count<=0.
*/
function resampleLevels(levels, count) {
	if (count <= 0) return [];
	if (levels.length === 0) return new Array(count).fill(0);
	if (levels.length === count) return levels.slice();
	const out = [];
	for (let i = 0; i < count; i++) {
		const idx = Math.min(levels.length - 1, Math.floor(i / count * levels.length));
		out.push(levels[idx] ?? 0);
	}
	return out;
}
function AudioVisualizer({ levels, variant = "bars", active = true, barCount, label = "Visualizador de nivel de audio", className, barClassName, color }) {
	const normalized = normalizeLevels(levels);
	if (variant === "pulse") {
		const scale = 1 + (active && normalized.length ? Math.max(...normalized) : 0);
		return /* @__PURE__ */ jsx("div", {
			role: "img",
			"aria-label": label,
			className,
			"data-fi-audio-visualizer": "pulse",
			"data-active": active ? "" : void 0,
			children: /* @__PURE__ */ jsx("span", {
				"data-fi-pulse-core": "",
				style: {
					display: "inline-block",
					transform: `scale(${scale})`,
					borderColor: color
				}
			})
		});
	}
	const bars = resampleLevels(normalized, barCount && barCount > 0 ? barCount : normalized.length);
	return /* @__PURE__ */ jsx("div", {
		role: "img",
		"aria-label": label,
		className,
		"data-fi-audio-visualizer": "bars",
		"data-active": active ? "" : void 0,
		style: {
			display: "inline-flex",
			alignItems: "flex-end"
		},
		children: bars.map((level, i) => {
			const pct = active ? Math.max(MIN_BAR_PCT, level * 100) : MIN_BAR_PCT;
			return /* @__PURE__ */ jsx("span", {
				"data-fi-audio-bar": "",
				className: barClassName,
				style: {
					height: `${pct}%`,
					backgroundColor: color
				}
			}, i);
		})
	});
}
export { AudioVisualizer, normalizeLevels, resampleLevels };

//# sourceMappingURL=AudioVisualizer.js.map