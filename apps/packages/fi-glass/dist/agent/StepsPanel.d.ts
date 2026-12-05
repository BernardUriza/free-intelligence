import { AgentTurnStatus, ToolCall } from "@free-intelligence/core";
import { AgentIconSet } from "./icons.js";
import { AgentClassNames } from "./types.js";
export interface StepsPanelProps {
  steps: ToolCall[];
  status: AgentTurnStatus;
  /** Optional target (URL/claim) the agent is working on, for the live label. */
  target?: string;
  classNames?: AgentClassNames;
  icons?: Partial<AgentIconSet>;
  /** Show the "still working" reassurance banner past the threshold (default true). */
  enableSlowBanner?: boolean;
  /** Milliseconds before the slow banner appears (default 12s). */
  slowThresholdMs?: number;
}
/**
 * Collapsible audit trail that lists every tool call as it happens. Auto-expands
 * while the turn is live and collapses on done. The "thinking" status is generic
 * here — fi-glass knows nothing about clinical/roast modes; the slow banner is a
 * plain prop (apps that have their own slow UI pass enableSlowBanner={false}).
 */
export declare function StepsPanel({ steps, status, target, classNames, icons, enableSlowBanner, slowThresholdMs }: StepsPanelProps): import("react").JSX.Element | null;