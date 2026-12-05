"use client";
import { useEffect, useState } from "react";
import { useTouchTargetStyle } from "../shell/touchTarget.js";
import { useComposerImages } from "../composer/useComposerImages.js";
import { useComposerFocus } from "./conversation-surface/hooks/useComposerFocus.js";
import { useSurfaceDictation } from "./conversation-surface/hooks/useSurfaceDictation.js";
import { useComposerAppend } from "./conversation-surface/hooks/useComposerAppend.js";
import { useSurfaceLayout } from "./conversation-surface/hooks/useSurfaceLayout.js";
import { TranscriptRegion } from "./conversation-surface/components/transcript/TranscriptRegion.js";
import { ComposerRegion } from "./conversation-surface/components/composer/ComposerRegion.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/agent/AgentConversationSurface.tsx
/**
* AgentConversationSurface — full-page agentic chat: a visible transcript above
* the live glass-box turn, with an explicit "new conversation" control.
*
* This is the agentic twin of shell/ChatSurface: ChatSurface renders a ChatHook
* (plain chat), this renders an AgentConversation (transcript + per-turn
* glass-box). It is the framework home for DD-002 — the consumer used to
* hand-roll this layout. Material-agnostic and app-neutral: no endpoint, token,
* branding or backend. Apps inject those via slots (emptyState, aboveComposer)
* and copy props.
*
* Pure orchestrator (REGION-PROPS-1): the orchestrator hands its props object
* to each region as `surface` and never re-threads passthroughs. Each region
* TYPES that object down to the capability slices it actually consumes
* (`ComposerRegionSurface` / `TranscriptRegionSurface`), so the boundary is
* enforced by the compiler instead of by convention — one object passed, a
* narrow contract received. The orchestrator owns only the shared state
* (input, images, dictation, focus, append) and hands each region what IT
* derives: the conversation slice, the composing state, the layout inset.
*/
function AgentConversationSurface(props) {
	const { conversation, layout = "viewport", voiceAdapter, onVoiceError, composerAppend, onComposerAppendConsumed, imageAttachments = false, maxAttachedImages, onImageAttachmentError } = props;
	const { messages, turn, author, isStreaming, turnError, turnNotice, dismissNotice, persistError, retryPersist, dismissPersistError, send, canSend, stop, retry, dismissError, newConversation, unsentText, unsentImages, clearUnsent } = conversation;
	const [input, setInput] = useState("");
	useTouchTargetStyle();
	const { rootStyle, contentInset } = useSurfaceLayout(layout);
	useComposerAppend({
		composerAppend,
		onComposerAppendConsumed,
		setInput
	});
	const dictation = useSurfaceDictation({
		voiceAdapter,
		input,
		setInput,
		onVoiceError
	});
	const inputRef = useComposerFocus({
		isStreaming,
		isTranscribing: dictation.isTranscribing
	});
	const images = useComposerImages({
		maxImages: maxAttachedImages,
		onError: onImageAttachmentError
	});
	const restoreImages = images.restore;
	useEffect(() => {
		if (!unsentText && !unsentImages) return;
		if (unsentText) setInput((current) => current.trim() ? current : unsentText);
		if (imageAttachments && unsentImages && unsentImages.length > 0) restoreImages(unsentImages);
		clearUnsent();
	}, [
		unsentText,
		unsentImages,
		imageAttachments,
		restoreImages,
		clearUnsent
	]);
	const onSend = () => {
		const t = input.trim();
		if (imageAttachments && images.encoding) return;
		const attached = imageAttachments ? images.toMessageImages() : [];
		if (!t && attached.length === 0) return;
		if (!send(t, attached.length > 0 ? attached : void 0)) return;
		setInput("");
		images.clear();
	};
	return /* @__PURE__ */ jsxs("div", {
		style: rootStyle,
		children: [/* @__PURE__ */ jsx(TranscriptRegion, {
			surface: props,
			conversation: {
				messages,
				turn,
				author,
				isStreaming,
				turnError,
				turnNotice,
				dismissNotice,
				retry,
				dismissError,
				persistError,
				retryPersist,
				dismissPersistError
			},
			contentInset
		}), /* @__PURE__ */ jsx(ComposerRegion, {
			surface: props,
			state: {
				input,
				setInput,
				onSend,
				canSend: (input.trim().length > 0 || imageAttachments && images.drafts.length > 0) && !(imageAttachments && images.encoding) && canSend,
				inputRef,
				dictation,
				isStreaming,
				onStop: stop,
				hasThread: messages.length > 0 || isStreaming,
				newConversation,
				images: imageAttachments ? images : null
			},
			contentInset
		})]
	});
}
export { AgentConversationSurface };

//# sourceMappingURL=AgentConversationSurface.js.map