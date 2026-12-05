"use client";
import { Loader2, Play, Volume2 } from "lucide-react";
import { FI_TOUCH_TARGET_CLASS, useTouchTargetStyle } from "../shell/touchTarget.js";
import { jsx } from "react/jsx-runtime";
// src/voice/SpeakButton.tsx
/**
* fi-glass · SpeakButton — Californio (element 98), configurable optional.
*
* A trigger button that asks the app to open/play TTS for some text. The button
* is pure presentation (lucide Volume2 + a click that calls onOpenPlayer); the
* actual synthesis/playback is the app's job (it owns the AudioPlayer + its
* VoiceAdapter). Extracted verbatim from aurity's chat/MessageActions SpeakButton,
* with the aurity `Button` replaced by a plain <button> + className props — the
* same move <CopyButton> made in Plutonio.
*
* CONFIGURABILITY (fire test): an app restyles via className/iconClassName, picks
* the size preset, or relabels via `title`. Defaults reproduce aurity's icon-only
* look. Drop it entirely by not rendering it.
*/
const ICON_SIZE = {
	xs: "w-3 h-3",
	sm: "w-3.5 h-3.5",
	md: "w-4 h-4"
};
const PAD_SIZE = {
	xs: "p-1",
	sm: "p-1.5",
	md: "p-2"
};
/** Pretty-print a voice id ("AvaNeural" → "Ava", "nova" → "Nova"). */
function formatVoiceName(voiceId) {
	const name = voiceId.match(/([A-Z][a-z]+)Neural$/)?.[1];
	if (name) return name;
	return voiceId.charAt(0).toUpperCase() + voiceId.slice(1);
}
function SpeakButton({ content, voice = "nova", isUserMessage = false, onOpenPlayer, busy = false, cached = false, size = "sm", className, iconClassName, title, busyTitle = "Generando audio…", cachedTitle = "Reproducir (ya generado)" }) {
	useTouchTargetStyle();
	const voiceDisplay = formatVoiceName(voice);
	const icon = iconClassName ?? ICON_SIZE[size];
	const label = busy ? busyTitle : cached ? cachedTitle : title ?? `Escuchar (${voiceDisplay})`;
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		onClick: () => {
			if (!busy) onOpenPlayer(content, voice, isUserMessage);
		},
		disabled: busy,
		"aria-busy": busy,
		className: `${FI_TOUCH_TARGET_CLASS} ${className ?? PAD_SIZE[size]}`,
		title: label,
		"aria-label": busy ? busyTitle : cached ? cachedTitle : `Escuchar mensaje con voz ${voiceDisplay}`,
		children: busy ? /* @__PURE__ */ jsx(Loader2, { className: `${icon} animate-spin` }) : cached ? /* @__PURE__ */ jsx(Play, { className: icon }) : /* @__PURE__ */ jsx(Volume2, { className: icon })
	});
}
export { SpeakButton };

//# sourceMappingURL=SpeakButton.js.map