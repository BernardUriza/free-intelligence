"use client";
import { useRef } from "react";
import { X } from "lucide-react";
import { COMPOSER_IMAGE_ACCEPT } from "./useComposerImages.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/composer/ComposerImageAttachments.tsx
/**
* fi-glass · composer image-attachment UI (OG118-IMAGE-UPLOAD-1):
*
*   - ComposerImageChips — thumbnail chips of the images attached to the
*     message being composed (ComposerFrame HEADER slot: a preview OF the
*     draft, exactly like the recorded-audio draft), each with a remove button.
*   - useImagePicker — the hidden file input + an `open()` to trigger it. Not a
*     button: attaching an image is ONE of the composer's capabilities, and they
*     all live behind the shared "+" (ComposerActions). A dedicated icon button
*     per capability is exactly the crowding the "+" exists to prevent.
*
* Presentation only — state lives in `useComposerImages`. Styling arrives via
* className props; sensible inline defaults keep an unstyled consumer usable.
*/
function ComposerImageChips({ drafts, onRemove, disabled = false, className, removeLabel = "Quitar imagen" }) {
	if (drafts.length === 0) return null;
	return /* @__PURE__ */ jsx("div", {
		className,
		"data-fi-image-chips": "",
		style: {
			display: "flex",
			flexWrap: "wrap",
			gap: "0.5rem"
		},
		children: drafts.map((draft) => /* @__PURE__ */ jsxs("div", {
			style: { position: "relative" },
			children: [/* @__PURE__ */ jsx("img", {
				src: draft.dataUrl,
				alt: draft.name,
				title: draft.name,
				style: {
					width: "3.5rem",
					height: "3.5rem",
					objectFit: "cover",
					borderRadius: "0.5rem",
					display: "block"
				}
			}), /* @__PURE__ */ jsx("button", {
				type: "button",
				"aria-label": `${removeLabel}: ${draft.name}`,
				onClick: () => onRemove(draft.id),
				disabled,
				"data-fi-image-remove": "",
				style: {
					position: "absolute",
					top: "-0.75rem",
					right: "-0.75rem",
					width: "2.75rem",
					height: "2.75rem",
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					border: "none",
					background: "transparent",
					cursor: disabled ? "default" : "pointer",
					padding: 0
				},
				children: /* @__PURE__ */ jsx("span", {
					style: {
						width: "1.25rem",
						height: "1.25rem",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						borderRadius: "9999px",
						background: "rgba(0,0,0,0.65)",
						color: "#fff"
					},
					children: /* @__PURE__ */ jsx(X, {
						size: 12,
						"aria-hidden": true
					})
				})
			})]
		}, draft.id))
	});
}
/**
* The image file-picker as a CAPABILITY, not a button: it hands back the hidden
* input to render and an `open()` for whatever affordance invokes it — today the
* shared "+" menu (ComposerActions).
*/
function useImagePicker(onFiles) {
	const inputRef = useRef(null);
	return {
		input: /* @__PURE__ */ jsx("input", {
			ref: inputRef,
			type: "file",
			accept: COMPOSER_IMAGE_ACCEPT,
			multiple: true,
			style: { display: "none" },
			"data-fi-image-input": "",
			onChange: (e) => {
				const files = Array.from(e.target.files ?? []);
				e.target.value = "";
				if (files.length > 0) onFiles(files);
			}
		}),
		open: () => inputRef.current?.click()
	};
}
export { ComposerImageChips, useImagePicker };

//# sourceMappingURL=ComposerImageAttachments.js.map