// src/theme/accentClasses.ts
/**
* The consumer's accent as Tailwind classes. Written as full literals so a
* consumer's Tailwind, which scans fi-glass's dist, generates them.
*/
const ACCENT_TEXT = "text-[color:var(--fi-accent,#34d399)]";
const ACCENT_TEXT_HOVER = "hover:text-[color:var(--fi-accent,#34d399)]";
const ACCENT_TEXT_LIGHT = "text-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_70%,white)]";
const ACCENT_TEXT_LIGHT_HOVER = "hover:text-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_70%,white)]";
const ACCENT_TEXT_MUTED = "text-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_60%,transparent)]";
const ACCENT_BG_SOFT = "bg-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_20%,transparent)]";
const ACCENT_BG_SOFT_HOVER = "hover:bg-[color:color-mix(in_srgb,var(--fi-accent,#34d399)_30%,transparent)]";
export { ACCENT_BG_SOFT, ACCENT_BG_SOFT_HOVER, ACCENT_TEXT, ACCENT_TEXT_HOVER, ACCENT_TEXT_LIGHT, ACCENT_TEXT_LIGHT_HOVER, ACCENT_TEXT_MUTED };

//# sourceMappingURL=accentClasses.js.map