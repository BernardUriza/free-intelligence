"use client";
import { Loader2 } from "lucide-react";
import { BUTTON_SIZES } from "./types.js";
import { jsx } from "react/jsx-runtime";
// src/voice/recording/RecordingButton.tsx
/**
* RecordingButton - Shared Recording Button Component
*
* A configurable circular button for recording controls.
* Used by: RecordingControls (medical), VoiceMicButton (chat)
*
* Features:
* - Multiple sizes (sm, md, lg, xl)
* - Configurable colors per state
* - Icon customization
* - Accessibility (aria-label, disabled states)
* - Optional pulse animations
*/
function RecordingButton({ size = "md", bgColor, icon: Icon, iconSpin = false, iconColor = "rec-icon-white", disabled = false, onClick, ariaLabel, className = "", borderStyle = "", animate = "", ref }) {
	const sizeConfig = BUTTON_SIZES[size];
	const DisplayIcon = iconSpin ? Loader2 : Icon;
	return /* @__PURE__ */ jsx("button", {
		ref,
		onClick,
		disabled,
		"aria-label": ariaLabel,
		className: `fi-recording-btn-base ${sizeConfig.button} ${bgColor} ${borderStyle} ${animate} ${disabled ? "rec-btn-disabled" : "rec-btn-enabled"} ${className}`,
		children: /* @__PURE__ */ jsx(DisplayIcon, { className: `${sizeConfig.icon} ${iconColor} ${iconSpin ? "rec-icon-spin" : ""}` })
	});
}
export { RecordingButton };

//# sourceMappingURL=RecordingButton.js.map