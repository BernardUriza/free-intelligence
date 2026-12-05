/**
 * AgentIconSet — the icons the agent panels need, with lucide defaults.
 *
 * Icons are injectable per panel (the `icons` prop merges over these defaults),
 * so an app can swap the icon language without forking the components. The tool
 * map is keyed by visual category (see toolClassify), not lucide names, so a
 * swap is a one-line change here.
 */
import { LucideIcon } from "lucide-react";
import { ToolCategory } from "./toolClassify.js";
export interface AgentIconSet {
  /** Plan checklist header. */
  plan: LucideIcon;
  /** Guard/warning indicator. */
  warning: LucideIcon;
  /** In-progress spinner (e.g. the "still working" banner). Spun via animate-spin. */
  spinner: LucideIcon;
  /** Assistant identity (Steps panel header). */
  bot: LucideIcon;
  /** Sources panel header. */
  sources: LucideIcon;
  /** Outgoing-link arrow on each source row. */
  external: LucideIcon;
  /** Per-category tool icons for the Steps audit trail. */
  tools: Record<ToolCategory, LucideIcon>;
}
export declare const defaultAgentIcons: AgentIconSet;
/** Merge caller overrides over the defaults (deep-merges the `tools` map). */
export declare function resolveIcons(overrides?: Partial<AgentIconSet>): AgentIconSet;
/** Resolve the icon for a raw tool name via its category. */
export declare function toolIcon(icons: AgentIconSet, name: string): LucideIcon;