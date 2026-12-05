/**
 * fi-glass · message style configuration
 * Copied verbatim from aurity ui/message/styles/message-styles.ts on 2026-06-01
 * (Plutonio). Class strings are identical so rendering is unchanged.
 *
 * Dense style inspired by Claude.ai / ChatGPT:
 * - No bubbles, text is protagonist
 * - Minimal spacing, subtle avatars
 *
 * NOTE: values are duplicated with aurity's local copy during the migration —
 * known debt, same call as the theme tokens. Apps override per-instance via the
 * className props on each primitive, so they never need to touch this file.
 */
export declare const messageStyles: {
  readonly container: {
    readonly base: "space-y-0.5";
    readonly padding: "px-4";
  };
  readonly message: {
    readonly base: "group relative py-3 px-4 -mx-4 [@media(max-width:768px)]:py-2.5 [@media(max-width:768px)]:px-3.5 [@media(max-width:768px)]:-mx-3.5 transition-colors duration-150";
    readonly user: "bg-transparent hover:bg-white/[0.02]";
    readonly assistant: "bg-white/[0.02] hover:bg-white/[0.04]";
    readonly borderRadius: "rounded-lg";
  };
  readonly avatar: {
    readonly size: "w-6 h-6";
    readonly base: "rounded-md flex items-center justify-center text-[10px] font-semibold flex-shrink-0";
    readonly user: "bg-violet-600/80 text-white";
    readonly assistant: "bg-amber-500/80 text-slate-900";
  };
  readonly meta: {
    readonly container: "flex items-baseline gap-2";
    readonly name: "text-[13px] font-medium text-slate-300";
    readonly time: "text-[11px] text-slate-500 tabular-nums";
  };
  readonly content: {
    readonly base: "text-[14px] leading-relaxed [@media(max-width:768px)]:text-[16px] [@media(max-width:768px)]:leading-[1.5]";
    readonly user: "text-slate-200";
    readonly assistant: "text-slate-100";
    readonly indent: "pl-8 [@media(max-width:768px)]:pl-0";
  };
  readonly actions: {
    readonly container: "\n      absolute top-2 right-2\n      flex items-center gap-0.5\n      opacity-0 group-hover:opacity-100\n      transition-opacity duration-150\n      bg-slate-800/95 backdrop-blur-sm rounded-md p-0.5\n      border border-slate-700/50 shadow-lg\n    ";
    readonly button: {
      readonly base: "p-1.5 rounded transition-colors duration-150";
      readonly idle: "hover:bg-slate-700 text-slate-300 hover:text-white";
      readonly active: "bg-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_20%,transparent)] text-[color:var(--fi-accent,#34d399)]";
      readonly speaking: "bg-amber-500/20 text-amber-400";
    };
    readonly icon: "w-3.5 h-3.5";
  };
  readonly dateDivider: {
    readonly container: "my-4 flex items-center gap-3";
    readonly line: "flex-1 h-px bg-gradient-to-r from-transparent via-slate-700/30 to-transparent";
    readonly label: "px-3 py-1 text-[10px] text-slate-500 font-medium bg-slate-900/50 rounded-full";
  };
  readonly typing: {
    readonly container: "flex items-center gap-2 px-4 py-2";
    readonly dot: "w-1.5 h-1.5 bg-amber-400/80 rounded-full";
    readonly animation: "animate-bounce";
  };
};
export declare const markdownStyles: {
  readonly p: "mb-3 last:mb-0";
  readonly strong: "font-semibold text-white";
  readonly em: "italic text-slate-300";
  readonly code: "px-1 py-0.5 bg-slate-800/80 rounded text-amber-300/90 font-mono text-[13px]";
  readonly pre: "my-3 p-3 bg-slate-900/80 rounded-lg border border-slate-700/30 overflow-x-auto text-[13px]";
  readonly ul: "my-2 pl-5 space-y-1.5 list-disc marker:text-slate-500";
  readonly ol: "my-2 pl-5 space-y-1.5 list-decimal marker:text-slate-400";
  readonly li: "pl-0.5 text-slate-200";
  readonly h1: "text-lg font-semibold text-white mt-4 mb-2";
  readonly h2: "text-base font-semibold text-white mt-3 mb-1.5";
  readonly h3: "text-sm font-semibold text-slate-100 mt-2 mb-1";
  readonly blockquote: "my-3 px-4 py-3 rounded-lg bg-white/[0.03] border border-slate-700/40 border-l-2 border-l-amber-500/60 text-slate-200 text-[13.5px]";
  readonly link: "text-[color:var(--fi-accent,#34d399)] hover:text-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_70%,white)] underline underline-offset-2 transition-colors";
};