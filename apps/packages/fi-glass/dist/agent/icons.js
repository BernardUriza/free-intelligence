import { AlertTriangle, BookOpen, Bot, ExternalLink, FileText, Globe, ListChecks, Loader2, Receipt, Search, Terminal, Wrench } from "lucide-react";
import { classifyTool } from "./toolClassify.js";
// src/agent/icons.ts
/**
* AgentIconSet — the icons the agent panels need, with lucide defaults.
*
* Icons are injectable per panel (the `icons` prop merges over these defaults),
* so an app can swap the icon language without forking the components. The tool
* map is keyed by visual category (see toolClassify), not lucide names, so a
* swap is a one-line change here.
*/
const defaultAgentIcons = {
	plan: ListChecks,
	warning: AlertTriangle,
	spinner: Loader2,
	bot: Bot,
	sources: Receipt,
	external: ExternalLink,
	tools: {
		search: Search,
		scrape: FileText,
		browser: Globe,
		rag: BookOpen,
		bash: Terminal,
		introspect: ListChecks,
		generic: Wrench
	}
};
/** Merge caller overrides over the defaults (deep-merges the `tools` map). */
function resolveIcons(overrides) {
	if (!overrides) return defaultAgentIcons;
	return {
		...defaultAgentIcons,
		...overrides,
		tools: {
			...defaultAgentIcons.tools,
			...overrides.tools ?? {}
		}
	};
}
/** Resolve the icon for a raw tool name via its category. */
function toolIcon(icons, name) {
	return icons.tools[classifyTool(name)];
}
export { defaultAgentIcons, resolveIcons, toolIcon };

//# sourceMappingURL=icons.js.map