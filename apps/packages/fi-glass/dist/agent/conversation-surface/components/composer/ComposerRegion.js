"use client";
import { Composer } from "../../../../composer/Composer.js";
import { ComposerFrame } from "../../../../composer/ComposerFrame.js";
import { ImagePlus } from "lucide-react";
import { ComposerImageChips, useImagePicker } from "../../../../composer/ComposerImageAttachments.js";
import { ComposerActions } from "../../../../composer/ComposerActions.js";
import { ComposerControls } from "./ComposerControls.js";
import { NewChatButton } from "./NewChatButton.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/agent/conversation-surface/components/composer/ComposerRegion.tsx
function ComposerRegion({ surface, state, contentInset }) {
	const { input, setInput, onSend, canSend, inputRef, dictation, isStreaming, onStop, hasThread, newConversation, images } = state;
	const { aboveComposer, composerHeader, composerHeaderClassName, composerFooterStart, composerFooterStartClassName, composerBoxClassName, composerAreaClassName, composerTextareaClassName, composerControlsClassName, composerPlaceholder, micSlotOverride, micSlotClassName, micButtonClassName, voiceVisualizerClassName, voiceVisualizerBarClassName, sendButtonClassName, sendButtonIconClassName, stopButtonClassName, showNewChatButton = true, newChatLabel = "New chat", showSendButton = true, sendLabel = "Enviar mensaje", stopLabel = "Detener respuesta", attachImageLabel = "Adjuntar imagen", composerActions, composerActionsLabel, composerActionsMenuClassName, composerActionsItemClassName, attachImageButtonClassName, imageChipsClassName } = surface;
	const imageChips = images && images.drafts.length > 0 ? /* @__PURE__ */ jsx(ComposerImageChips, {
		drafts: images.drafts,
		onRemove: images.remove,
		disabled: isStreaming,
		className: imageChipsClassName
	}) : null;
	const imagePicker = useImagePicker((files) => void (images && images.addFiles(files)));
	const actions = [...images ? [{
		id: "attach-image",
		label: attachImageLabel,
		icon: /* @__PURE__ */ jsx(ImagePlus, {
			size: 16,
			"aria-hidden": true
		}),
		onSelect: imagePicker.open
	}] : [], ...composerActions ?? []];
	const attachButton = actions.length > 0 ? /* @__PURE__ */ jsxs(Fragment, { children: [images ? imagePicker.input : null, /* @__PURE__ */ jsx(ComposerActions, {
		actions,
		disabled: isStreaming,
		label: composerActionsLabel,
		className: attachImageButtonClassName,
		menuClassName: composerActionsMenuClassName,
		itemClassName: composerActionsItemClassName
	})] }) : null;
	const header = imageChips || composerHeader ? /* @__PURE__ */ jsxs(Fragment, { children: [imageChips, composerHeader] }) : void 0;
	const footerStart = attachButton || composerFooterStart ? /* @__PURE__ */ jsxs(Fragment, { children: [attachButton, composerFooterStart] }) : void 0;
	const footer = showSendButton || micSlotOverride != null || dictation.micAvailable ? /* @__PURE__ */ jsx(ComposerControls, {
		dictation,
		micSlotOverride,
		micSlotClassName,
		micButtonClassName,
		voiceVisualizerClassName,
		voiceVisualizerBarClassName,
		showSendButton,
		canSend,
		isStreaming,
		onSend,
		onStop,
		sendLabel,
		stopLabel,
		sendButtonClassName,
		sendButtonIconClassName,
		stopButtonClassName
	}) : null;
	return /* @__PURE__ */ jsx("div", {
		style: {
			paddingTop: "var(--fi-composer-bar-pt, 0.75rem)",
			paddingBottom: "calc(var(--fi-composer-bar-pb, 1.25rem) + env(safe-area-inset-bottom, 0px))",
			paddingLeft: "calc(var(--fi-composer-bar-px, 1rem) + env(safe-area-inset-left, 0px))",
			paddingRight: "calc(var(--fi-composer-bar-px, 1rem) + env(safe-area-inset-right, 0px))",
			borderTop: "1px solid rgba(255,255,255,0.06)"
		},
		children: /* @__PURE__ */ jsxs("div", {
			style: {
				maxWidth: contentInset,
				margin: "0 auto",
				width: "100%",
				containerType: "inline-size",
				containerName: "fi-composer"
			},
			children: [
				hasThread && showNewChatButton && /* @__PURE__ */ jsx(NewChatButton, {
					onClick: newConversation,
					disabled: isStreaming,
					label: newChatLabel
				}),
				aboveComposer && /* @__PURE__ */ jsx("div", {
					className: "fi-surface-above-composer",
					style: { marginBottom: "0.5rem" },
					children: aboveComposer
				}),
				/* @__PURE__ */ jsx(ComposerFrame, {
					className: composerBoxClassName,
					header,
					headerClassName: composerHeaderClassName,
					footerClassName: composerControlsClassName,
					footerStart,
					footerStartClassName: composerFooterStartClassName,
					footer,
					children: /* @__PURE__ */ jsx(Composer, {
						message: input,
						loading: isStreaming,
						placeholder: composerPlaceholder,
						onMessageChange: setInput,
						onSend,
						onPaste: images ? (e) => {
							if (images.handlePaste(e)) e.preventDefault();
						} : void 0,
						areaClassName: composerAreaClassName,
						textareaClassName: composerTextareaClassName,
						wrapperStyle: {
							flex: "1 1 0%",
							minWidth: 0
						},
						textareaRef: inputRef
					})
				})
			]
		})
	});
}
export { ComposerRegion };

//# sourceMappingURL=ComposerRegion.js.map