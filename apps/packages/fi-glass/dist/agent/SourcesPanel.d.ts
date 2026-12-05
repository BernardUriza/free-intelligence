import { AgentIconSet } from "./icons.js";
import { AgentClassNames } from "./types.js";
export interface SourcesPanelProps {
  /** Evidence references (e.g. source URLs). Contract field name = `sources`. */
  sources: string[];
  classNames?: AgentClassNames;
  icons?: Partial<AgentIconSet>;
  /** Header label (default "Sources"). */
  label?: string;
}
/**
 * The Sources panel — the references the agent actually fetched/cited. fi-glass
 * ships a neutral default; an app with branded styling (e.g. insult_ai's Bright
 * Data receipts) can pass its row class via `classNames.sourceRow`, or replace
 * this whole panel through the AgentPanel's `renderSources` slot.
 */
export declare function SourcesPanel({ sources, classNames, icons, label }: SourcesPanelProps): import("react").JSX.Element | null;