import { foldAssistantTurn, makeUserMessage, mergeConversationMessages } from "./transcript.js";
import { COPY } from "../copy.generated.js";
// src/agent/conversation-state.ts
function deferredNotice(author) {
	return {
		kind: "deferred",
		message: COPY.turnDeferredNotice(author.name)
	};
}
function initialConversationState(seed = []) {
	return {
		messages: seed,
		pending: false,
		failure: null,
		notice: null,
		timedOut: false,
		unsent: {
			text: null,
			images: null
		},
		lastSent: null,
		skipPersist: true
	};
}
const NO_DRAFT = {
	text: null,
	images: null
};
/**
* Revert the optimistic user message that is still the thread's tail, handing
* its content back as `unsent`.
*
* Reverting used to DESTROY what the user wrote: the message left the thread and
* existed nowhere else, so a turn the watchdog killed took the prompt with it.
* Both failure paths (transport error, timeout) route through here so neither can
* forget — and it hands back the images too, because the composer already cleared
* its drafts on send.
*/
function revertOptimistic(state, controlled) {
	if (controlled) return state;
	const last = state.messages[state.messages.length - 1];
	if (last?.role !== "user") return state;
	return {
		...state,
		messages: state.messages.slice(0, -1),
		unsent: {
			text: last.content,
			images: last.images && last.images.length > 0 ? last.images : null
		}
	};
}
/** Pure reducer: apply one conversation event, returning a new state. */
function applyConversationEvent(state, event) {
	switch (event.type) {
		case "send": {
			const text = event.text.trim();
			const images = event.images && event.images.length > 0 ? event.images : void 0;
			if (!text && !images) return state;
			const next = {
				...state,
				pending: true,
				failure: null,
				notice: null,
				timedOut: false,
				unsent: NO_DRAFT,
				lastSent: {
					text,
					...images ? { images } : {}
				},
				skipPersist: true
			};
			if (event.controlled) return next;
			return {
				...next,
				messages: [...state.messages, makeUserMessage(text, event.author, images)]
			};
		}
		case "turn_settled": {
			if (!state.pending) return state;
			const base = {
				...state,
				pending: false
			};
			if (event.controlled || !event.turn.text && event.turn.reactions.length === 0) {
				if (event.turn.deferred) return {
					...base,
					notice: deferredNotice(event.turn.author ?? event.author)
				};
				if (event.controlled) return base;
				if (event.stopped) return {
					...base,
					messages: [...state.messages],
					skipPersist: false
				};
				return {
					...revertOptimistic(base, false),
					failure: {
						kind: "empty",
						message: COPY.turnEmpty
					}
				};
			}
			return {
				...base,
				messages: [...state.messages, foldAssistantTurn(event.turn, event.author)],
				skipPersist: false
			};
		}
		case "turn_failed": {
			if (!state.pending) return state;
			const reverted = revertOptimistic({
				...state,
				pending: false
			}, event.controlled);
			if (event.appHandled) return reverted;
			return {
				...reverted,
				failure: {
					kind: "stream",
					message: event.message || COPY.turnFailed
				}
			};
		}
		case "turn_timeout":
			if (!state.pending || state.timedOut) return state;
			return {
				...revertOptimistic({
					...state,
					pending: false
				}, event.controlled),
				timedOut: true,
				failure: {
					kind: "timeout",
					message: COPY.turnTimeout
				}
			};
		case "dismiss_failure": return state.failure === null ? state : {
			...state,
			failure: null,
			timedOut: false
		};
		case "dismiss_notice": return state.notice === null ? state : {
			...state,
			notice: null
		};
		case "clear_unsent": return state.unsent.text === null && state.unsent.images === null ? state : {
			...state,
			unsent: NO_DRAFT
		};
		case "hydrate": return {
			...initialConversationState(event.messages),
			lastSent: state.lastSent
		};
		case "merge_seed": {
			const messages = mergeConversationMessages(state.messages, event.messages);
			return messages === state.messages ? state : {
				...state,
				messages,
				skipPersist: true
			};
		}
		case "persist_skip_consumed": return state.skipPersist ? {
			...state,
			skipPersist: false
		} : state;
		default: return state;
	}
}
export { applyConversationEvent, initialConversationState };

//# sourceMappingURL=conversation-state.js.map