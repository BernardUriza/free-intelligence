"use client";
import { Loader2, Mic, MicOff, Square } from "lucide-react";
import { FI_TOUCH_TARGET_CLASS, useTouchTargetStyle } from "../shell/touchTarget.js";
import { jsx } from "react/jsx-runtime";
// src/voice/ComposerMicSlot.tsx
/**
* fi-glass · ComposerMicSlot — the reusable "place a mic here" primitive.
*
* The og118 canary surfaced a real gap: the composer has nowhere to host a
* record button, and there is no STT adapter wired yet. The wrong fix is a
* local mic in og118; the right one is a framework slot that renders the mic in
* the correct visual states NOW and lights up later when a VoiceAdapter with
* `transcribe` exists — without this component ever importing STT, a provider,
* or the network.
*
* Contract: the slot is `available={false}` by default. While unavailable it
* renders a clearly-disabled mic with an explanatory label (so the affordance
* is discoverable but obviously not yet usable). When a consumer passes
* `available` (i.e. it has an STT adapter), the slot becomes an enabled
* record/stop toggle that delegates to the consumer's `onStart`/`onStop`; the
* actual capture + transcription stay in the consumer, never here.
*
* Accessibility: the button always carries a state-aware aria-label, exposes
* aria-pressed while recording, and sets disabled + aria-disabled when
* unavailable or busy so it is skipped/announced correctly by assistive tech.
*/
const ICON = "w-4 h-4";
const BTN = "p-2 disabled:opacity-40";
function ComposerMicSlot({ available = false, recording = false, busy = false, onStart, onStop, unavailableLabel = "Dictado por voz no disponible todavía", startLabel = "Iniciar dictado por voz", stopLabel = "Detener dictado por voz", busyLabel = "Transcribiendo…", className, buttonClassName, iconClassName }) {
	useTouchTargetStyle();
	const btnClass = `${FI_TOUCH_TARGET_CLASS} ${buttonClassName ?? BTN}`;
	const iconClass = iconClassName ?? ICON;
	const disabled = !available || busy;
	const label = !available ? unavailableLabel : busy ? busyLabel : recording ? stopLabel : startLabel;
	const handleClick = () => {
		if (disabled) return;
		if (recording) onStop?.();
		else onStart?.();
	};
	return /* @__PURE__ */ jsx("div", {
		className,
		"data-fi-mic-slot": "",
		"data-available": available ? "" : void 0,
		children: /* @__PURE__ */ jsx("button", {
			type: "button",
			onClick: handleClick,
			disabled,
			"aria-disabled": disabled,
			"aria-pressed": available ? recording : void 0,
			"aria-label": label,
			title: !available ? unavailableLabel : void 0,
			className: btnClass,
			children: /* @__PURE__ */ jsx(!available ? MicOff : busy ? Loader2 : recording ? Square : Mic, {
				className: busy ? `${iconClass} animate-spin` : iconClass,
				"aria-hidden": true
			})
		})
	});
}
export { ComposerMicSlot };

//# sourceMappingURL=ComposerMicSlot.js.map