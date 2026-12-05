"use client";
import { AutoResizeTextarea } from "./AutoResizeTextarea.js";
import { jsx } from "react/jsx-runtime";
// src/composer/Composer.tsx
function Composer({ message, loading = false, disabled = false, placeholder = "Escribe tu mensaje...", onMessageChange, onSend, onPaste, maxRows = 5, areaClassName, wrapperClassName, wrapperStyle, textareaClassName, id, name, textareaRef }) {
	const handleKeyDown = (e) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			if (loading || disabled) return;
			onSend();
		}
	};
	return /* @__PURE__ */ jsx("div", {
		className: areaClassName,
		"data-fi-composer-slot": "area",
		children: /* @__PURE__ */ jsx(AutoResizeTextarea, {
			ref: textareaRef,
			id,
			name,
			value: message,
			onChange: (e) => onMessageChange(e.target.value),
			onKeyDown: handleKeyDown,
			onPaste,
			placeholder,
			disabled,
			maxRows,
			showCounter: false,
			wrapperClassName,
			wrapperStyle,
			className: textareaClassName
		})
	});
}
export { Composer };

//# sourceMappingURL=Composer.js.map