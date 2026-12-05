import { glassTokens } from "./glass-tokens.generated.js";
// src/theme/glass-chat-preset.ts
/**
* glassChatPreset — the typed mirror of the glass-chat visual preset (B3-V1).
*
* The runtime CSS lives next to this file (glass-chat.css) and emits the same
* values as `--glass-chat-*` custom properties; this object is the typed mirror
* (same phase-1 contract as `glassTheme` ↔ tokens.css): it gives programmatic
* access to the values and lets a consumer reference an accent/surface without
* hardcoding the literal.
*
* Glass-material-specific by design: a future `fi-<material>` ships its own chat
* preset. Domain styling (AURITY's clinical personas) is NOT here — only the
* reusable glassmorphism chat look.
*/
const glassChatPreset = {
	accentFrom: glassTokens.accentDeep,
	accentTo: glassTokens.accentTo,
	accentText: glassTokens.accentText,
	body: glassTokens.bgDeep,
	bgFrom: glassTokens.bgDeep,
	bgMid: glassTokens.bgMid,
	bgGlow: glassTokens.glow,
	surface: glassTokens.surface,
	surfaceBorder: glassTokens.surfaceBorder,
	bubbleUser: glassTokens.bubbleUser,
	bubbleUserBorder: glassTokens.bubbleUserBorder,
	bubbleAssistant: glassTokens.bubbleAssistant,
	bubbleBorder: glassTokens.bubbleBorder,
	watermarkOpacity: glassTokens.watermarkOpacity,
	text: glassTokens.text,
	textMuted: glassTokens.textMuted,
	shadow: glassTokens.shadow,
	radius: glassTokens.radius
};
export { glassChatPreset };

//# sourceMappingURL=glass-chat-preset.js.map