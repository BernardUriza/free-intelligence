/**
 * Transcript bridge — fold the live agentic turn into flat chat messages.
 *
 * Pure, framework-agnostic (no React, no transport). The agent contract models
 * ONE live turn (AgentTurnState); a conversation surface needs the thread as a
 * flat list. These two helpers bridge `AgentTurnState` → `ChatMessage` so any
 * shell (fi-glass and beyond) can keep a visible transcript without re-deriving
 * the mapping. Moved here from the og118 consumer (DD-002-LESSON): a reusable
 * primitive belongs in the framework, not the app wrapper.
 *
 * NO TEXT WITHOUT AN AUTHOR: both helpers take the speaker as a REQUIRED
 * argument. A shell whose user can swap the answering persona must never fold a
 * bubble the transcript cannot attribute — the alternative (an optional author
 * the consumer may forget) is exactly how og118 spent every turn claiming
 * "og118" answered while an element actually did.
 */
import { ChatMessage, MessageImage } from "../chat/message.js";
import { MessageAuthor } from "./events.js";
import { AgentTurnState } from "./state.js";
/** A user message, ready to render optimistically the instant the user sends.
 * `images` attaches vision input (OG118-IMAGE-UPLOAD-1); empty/absent folds to
 * the exact text-only shape every existing consumer produces. */
export declare function makeUserMessage(text: string, author: MessageAuthor, images?: MessageImage[]): ChatMessage;
/**
 * Fold a finished turn's answer into an assistant message. The answer text is
 * the message content; the agentic provenance (declared plan + per-step
 * outcomes, tool calls, evidence) is snapshotted into `trace` so the durable
 * transcript re-renders the same glass-box the live turn showed — the "see the
 * execution, not just the result" differentiator survives the fold. A turn with
 * no provenance at all folds with no `trace`, unchanged.
 *
 * Model provenance rides the TRACE, not `metadata`: persistence drops metadata
 * by design (apps stash secrets there), so a model chip read from it showed on
 * the live turn and vanished on reload — a badge that was never once seen after
 * a refresh. It is provenance, and provenance persists.
 *
 * Authorship comes from the turn itself when the backend named a speaker (the
 * `author` event — the resolved persona/element); `defaultAuthor` is the agent's
 * own identity, used when it did not. Required, so the folded message always
 * knows who spoke.
 */
export declare function foldAssistantTurn(turn: AgentTurnState, defaultAuthor: MessageAuthor): ChatMessage;
/**
 * Union of two copies of one thread by (role, timestamp, content): every message
 * of `target` plus the ones only `source` has, ordered by timestamp (stable for ties).
 *
 * @returns `target` itself (same reference) when `source` adds nothing.
 */
export declare function mergeConversationMessages(target: ChatMessage[], source: ChatMessage[]): ChatMessage[];