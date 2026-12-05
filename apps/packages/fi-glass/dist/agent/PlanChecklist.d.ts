import { ReactNode } from "react";
import { AgentPlan, GuardRejection } from "@free-intelligence/core";
import { AgentIconSet } from "./icons.js";
import { AgentClassNames } from "./types.js";
export interface PlanChecklistProps {
  plan: AgentPlan | null;
  classNames?: AgentClassNames;
  icons?: Partial<AgentIconSet>;
  /**
   * Override the guard-rejection banner. The guard is a QUALITY woven into the
   * plan, not a separate widget — when a rejection is present this renders it.
   * The default copy is generic ("A guard blocked this plan"); apps that want
   * their own wording (e.g. "PlanGuard blocked this plan") pass this slot.
   */
  renderGuardBanner?: (rejection: GuardRejection) => ReactNode;
}
/**
 * The agent's plan-of-action as a live checklist. Renders only when a plan was
 * declared. Visual rule: signal > detail — this says WHAT the agent committed
 * to; the Steps panel shows every tool call as it happens.
 */
export declare function PlanChecklist({ plan, classNames, icons, renderGuardBanner }: PlanChecklistProps): import("react").JSX.Element | null;