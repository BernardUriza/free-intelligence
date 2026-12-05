import { ReactNode } from "react";
import { AgentTurnState, GuardRejection } from "@free-intelligence/core";
import { AgentIconSet } from "./icons.js";
import { AgentClassNames } from "./types.js";
export interface AgentPanelProps {
  /**
   * The reduced state of one agentic turn (built by core's `applyAgentEvent`).
   * Passed directly — NOT via the AgentHook — because consumers render a panel
   * per historical turn/message, and the hook models only the current turn.
   * A single-turn app simply passes `agentHook.turn`.
   */
  turn: AgentTurnState;
  /** Optional target (URL/claim) for the Steps live label. */
  target?: string;
  classNames?: AgentClassNames;
  icons?: Partial<AgentIconSet>;
  enableSlowBanner?: boolean;
  slowThresholdMs?: number;
  /** Replace the default Sources panel (e.g. an app's branded source list). */
  renderSources?: (sources: string[]) => ReactNode;
  /** Override the guard-rejection banner (copy is app-owned). */
  renderGuardBanner?: (rejection: GuardRejection) => ReactNode;
}
/**
 * The glass-box agentic panel: Plan (contract, guard woven in) + Steps (live
 * audit trail) + Sources (evidence). Each sub-panel self-hides when it has
 * nothing to show, so an early/no-tool turn degrades gracefully.
 */
export declare function AgentPanel({ turn, target, classNames, icons, enableSlowBanner, slowThresholdMs, renderSources, renderGuardBanner }: AgentPanelProps): import("react").JSX.Element;