/**
 * ConversationState — the reduced state of a whole agentic CONVERSATION (the
 * thread across turns), plus the pure `applyConversationEvent` reducer that
 * derives it.
 *
 * Sibling of {@link ./state} one level up: `AgentTurnState` reduces the wire
 * events of ONE streaming turn; this reduces the lifecycle of the conversation
 * those turns live in — the optimistic push, the fold, the revert that hands the
 * user's words back, the recoverable-failure banners, persistence bookkeeping.
 *
 * WHY IT MOVED HERE (framework-first-canary, the demotion's mirror): fi-glass's
 * `useAgentConversation` held this logic across 7 `useState` + 10 `useRef` in a
 * 575-line hook, so the rules of the machine — "a failed turn must never cost
 * the user their words", "an optimistic push is not a confirmed turn" — could
 * only be exercised by mounting React and driving a fake transport. They are not
 * React rules; they are conversation rules, identical for every shell. Here they
 * are one value and one function, testable with plain assertions.
 *
 * Pure: no React, no transport, no timers, no I/O. Immutable: every event
 * returns a new state object. Time enters as an EVENT (`turn_timeout`), never as
 * a clock read — same discipline as the turn reducer's heartbeat counter.
 */
import { ChatMessage, MessageImage } from "../chat/message.js";
import { MessageAuthor } from "./events.js";
import { AgentTurnState } from "./state.js";
/**
 * A turn that settled WITHOUT its answer because the engine is still working
 * (`AgentTurnState.deferred`). Not a failure: nothing to retry, the answer lands
 * in the thread out of band and the shell shows this until the thread refreshes.
 */
export interface TurnNotice {
  kind: 'deferred';
  message: string;
}
/** Why a turn failed, in terms a shell can render a recovery banner from. */
export interface TurnFailure {
  /** `empty` = the turn settled with no text, no reaction and no deferral: silence is a failure. */
  kind: 'stream' | 'timeout' | 'empty';
  message: string;
}
/**
 * What a failed turn hands back so the shell can restore it into the composer.
 * Carries the WHOLE message: returning only the text let a shell re-send a
 * prompt whose images had silently ceased to exist.
 */
export interface UnsentDraft {
  text: string | null;
  images: MessageImage[] | null;
}
/** The reduced state of the conversation. */
export interface ConversationState {
  /** The visible thread. */
  messages: ChatMessage[];
  /** Set while an optimistically-pushed turn is still in flight; gates the fold. */
  pending: boolean;
  /** A recoverable turn failure the shell renders instead of a zombie panel. */
  failure: TurnFailure | null;
  /** The last turn was released without its answer; shown until the thread refreshes. */
  notice: TurnNotice | null;
  /** True once a turn timed out; keeps the watchdog from re-arming on it. */
  timedOut: boolean;
  /** What a failed turn handed back, for the shell to restore. */
  unsent: UnsentDraft;
  /** The last send, replayed verbatim by a retry (text AND images). */
  lastSent: {
    text: string;
    images?: MessageImage[];
  } | null;
  /**
   * True when the current `messages` change is NOT a confirmed, settled turn
   * (the mount seed, a conversation switch, the optimistic push). A shell
   * persists only when this is false, so a failed turn never leaves a durable
   * lone user message.
   */
  skipPersist: boolean;
}
export type ConversationEvent =
/** The user sent. `controlled` shells do not get an optimistic push. */
{
  type: 'send';
  text: string;
  images?: MessageImage[];
  author: MessageAuthor;
  controlled: boolean;
} |
/** The transport finished cleanly. Folds the assistant turn in. */
/** `stopped`: the USER ended the turn; an empty settle is then a choice, not a failure. */
{
  type: 'turn_settled';
  turn: AgentTurnState;
  author: MessageAuthor;
  controlled: boolean;
  stopped?: boolean;
} |
/**
 * The transport reported failure. `appHandled` means the app renders its own
 * banner for this error class (e.g. a 401 token gate), so the generic
 * recoverable failure is suppressed — the revert still happens either way.
 */
{
  type: 'turn_failed';
  message?: string;
  controlled: boolean;
  appHandled?: boolean;
} |
/** The idle watchdog fired. Time as an event keeps the reducer pure. */
{
  type: 'turn_timeout';
  controlled: boolean;
} | {
  type: 'dismiss_failure';
} | {
  type: 'dismiss_notice';
} |
/** The shell restored `unsent` into its composer. */
{
  type: 'clear_unsent';
} |
/** Load a different conversation (or start a fresh one). */
{
  type: 'hydrate';
  messages: ChatMessage[];
} |
/**
 * The server's copy of THIS thread arrived (a worker appended mid-turn). It is
 * unioned into the live thread; the pending turn is untouched and the merge is not a confirmed turn.
 */
{
  type: 'merge_seed';
  messages: ChatMessage[];
} |
/**
 * The shell CONSUMED the skip: it saw `skipPersist` and declined to persist
 * this change. One-shot — the flag clears so the NEXT confirmed change
 * persists normally. (Getting this backwards makes the shell skip forever and
 * nothing is ever saved.)
 */
{
  type: 'persist_skip_consumed';
};
export declare function initialConversationState(seed?: ChatMessage[]): ConversationState;
/** Pure reducer: apply one conversation event, returning a new state. */
export declare function applyConversationEvent(state: ConversationState, event: ConversationEvent): ConversationState;