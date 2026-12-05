"use client";
import { PlanChecklist } from "./PlanChecklist.js";
import { StepsPanel } from "./StepsPanel.js";
import { SourcesPanel } from "./SourcesPanel.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/agent/AgentPanel.tsx
/**
* The glass-box agentic panel: Plan (contract, guard woven in) + Steps (live
* audit trail) + Sources (evidence). Each sub-panel self-hides when it has
* nothing to show, so an early/no-tool turn degrades gracefully.
*/
function AgentPanel({ turn, target, classNames, icons, enableSlowBanner, slowThresholdMs, renderSources, renderGuardBanner }) {
	return /* @__PURE__ */ jsxs(Fragment, { children: [
		/* @__PURE__ */ jsx(PlanChecklist, {
			plan: turn.plan,
			classNames,
			icons,
			renderGuardBanner
		}),
		/* @__PURE__ */ jsx(StepsPanel, {
			steps: turn.steps,
			status: turn.status,
			target,
			classNames,
			icons,
			enableSlowBanner,
			slowThresholdMs
		}),
		renderSources ? renderSources(turn.sources) : /* @__PURE__ */ jsx(SourcesPanel, {
			sources: turn.sources,
			classNames,
			icons
		})
	] });
}
export { AgentPanel };

//# sourceMappingURL=AgentPanel.js.map