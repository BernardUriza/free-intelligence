"use client";
import { resolveIcons } from "./icons.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/agent/PlanChecklist.tsx
/**
* The agent's plan-of-action as a live checklist. Renders only when a plan was
* declared. Visual rule: signal > detail — this says WHAT the agent committed
* to; the Steps panel shows every tool call as it happens.
*/
function PlanChecklist({ plan, classNames, icons, renderGuardBanner }) {
	if (!plan || plan.steps.length === 0) return null;
	const ic = resolveIcons(icons);
	const PlanIcon = ic.plan;
	const WarnIcon = ic.warning;
	const card = classNames?.card ?? "";
	const hint = classNames?.hint ?? "";
	const done = plan.steps.filter((s) => s.status === "done").length;
	const total = plan.steps.length;
	const rejection = plan.rejection ?? null;
	const matchedIndexes = new Set(rejection?.matched.map((m) => m.index) ?? []);
	const outcome = plan.outcome ?? null;
	const outcomeBadge = outcome === "completed" ? {
		label: "completed",
		tone: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
	} : outcome === "failed" ? {
		label: "failed",
		tone: "border-red-500/30 bg-red-500/10 text-red-300"
	} : outcome === "cancelled" ? {
		label: "cancelled",
		tone: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400"
	} : null;
	const amended = plan.amended ?? null;
	const amendedLabel = amended === "replan" ? "re-planned" : amended === "insert" ? "revised" : null;
	return /* @__PURE__ */ jsxs("div", {
		className: `${card} mb-2 text-sm`.trim(),
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "flex items-center justify-between gap-2 text-zinc-300",
				children: [/* @__PURE__ */ jsxs("span", {
					className: "inline-flex items-center gap-2 font-medium",
					children: [
						/* @__PURE__ */ jsx(PlanIcon, {
							className: "h-4 w-4 text-zinc-400",
							"aria-hidden": true
						}),
						"plan",
						amendedLabel && /* @__PURE__ */ jsx("span", {
							className: "rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-amber-300",
							children: amendedLabel
						}),
						outcomeBadge && /* @__PURE__ */ jsx("span", {
							className: `rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wide ${outcomeBadge.tone}`,
							children: outcomeBadge.label
						})
					]
				}), /* @__PURE__ */ jsxs("span", {
					className: `${hint} text-xs tabular-nums`.trim(),
					children: [
						done,
						" / ",
						total
					]
				})]
			}),
			rejection && (renderGuardBanner ? renderGuardBanner(rejection) : /* @__PURE__ */ jsxs("div", {
				className: "mt-2 flex items-start gap-2 rounded border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-200",
				children: [/* @__PURE__ */ jsx(WarnIcon, {
					className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400",
					"aria-hidden": true
				}), /* @__PURE__ */ jsxs("div", {
					className: "flex flex-col gap-0.5",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "font-medium",
							children: "A guard blocked this plan"
						}),
						/* @__PURE__ */ jsx("span", {
							className: "text-amber-200/80",
							children: rejection.reason
						}),
						rejection.guard && /* @__PURE__ */ jsxs("span", {
							className: `${hint} text-[10px] uppercase tracking-wide text-amber-300/60`.trim(),
							children: ["guard: ", rejection.guard]
						})
					]
				})]
			})),
			/* @__PURE__ */ jsx("ol", {
				className: "mt-2 space-y-1.5",
				children: plan.steps.map((step, i) => {
					const isRunning = step.status === "running";
					const isPending = step.status === "pending";
					const isDone = step.status === "done";
					const isFailed = step.status === "failed";
					const isCancelled = step.status === "cancelled";
					const labelTone = matchedIndexes.has(i) ? "text-amber-300 line-through decoration-amber-500/60" : isFailed ? "text-red-400" : isCancelled ? "text-zinc-500 line-through decoration-zinc-600" : isDone ? "text-zinc-300" : isRunning ? "text-zinc-100" : "text-zinc-500";
					return /* @__PURE__ */ jsxs("li", {
						className: "flex flex-col gap-0.5",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "flex items-center gap-2 text-xs",
								children: [
									/* @__PURE__ */ jsx("span", {
										className: `h-5 w-1 shrink-0 rounded-full ${isFailed ? "text-red-400" : isCancelled ? "text-zinc-500 bg-zinc-500" : isDone ? "text-emerald-400 bg-emerald-400" : isRunning ? "text-amber-300 bg-amber-300" : "text-zinc-600 bg-zinc-700"} ${isRunning ? "shadow-[0_0_10px_rgb(251_191_36/0.45)]" : ""}`,
										"aria-label": step.status
									}),
									/* @__PURE__ */ jsx("span", {
										className: `flex-1 truncate ${labelTone}`,
										children: step.label
									}),
									isPending && /* @__PURE__ */ jsx("span", {
										className: `${hint} text-[10px] uppercase tracking-wide`.trim(),
										children: "queued"
									}),
									isRunning && /* @__PURE__ */ jsx("span", {
										className: "text-[10px] uppercase tracking-wide text-amber-300",
										children: "running"
									}),
									isCancelled && /* @__PURE__ */ jsx("span", {
										className: `${hint} text-[10px] uppercase tracking-wide`.trim(),
										children: "cancelled"
									})
								]
							}),
							step.summary && isDone && /* @__PURE__ */ jsx("div", {
								className: `${hint} pl-5 font-mono text-[11px] text-zinc-500`.trim(),
								children: step.summary
							}),
							step.error && isFailed && /* @__PURE__ */ jsx("div", {
								className: "pl-5 font-mono text-[11px] text-red-400/80",
								children: step.error
							}),
							step.error && isCancelled && /* @__PURE__ */ jsx("div", {
								className: "pl-5 font-mono text-[11px] text-zinc-500",
								children: step.error
							}),
							step.note && /* @__PURE__ */ jsxs("div", {
								className: "pl-5 text-[11px] italic text-zinc-400",
								children: ["note: ", step.note]
							})
						]
					}, i);
				})
			})
		]
	});
}
export { PlanChecklist };

//# sourceMappingURL=PlanChecklist.js.map