import { AgentHook, AgentTurnState, ChatMessage, MessageAuthor, MessageImage, TurnNotice } from "@free-intelligence/core";
/**
 * Predicate an app passes to CLAIM a specific error class as its own. When it
 * returns true for a failed turn, the conversation still reverts the optimistic
 * message but does NOT raise the generic recoverable `turnError` — the app shows
 * its own UI instead (e.g. og118's 401 token-gate banner, where a blind "retry"
 * would just 401 again). The idle-timeout failure is never app-handled.
 */
export type AppHandledError = (turn: AgentTurnState) => boolean;
/** A recoverable failure of the in-flight turn, surfaced for retry/dismiss. */
export interface TurnError {
  /** `timeout` = the idle watchdog fired; `stream` = the transport reported error; `empty` = it settled saying nothing. */
  kind: 'timeout' | 'stream' | 'empty';
  /** Human-readable, app-displayable reason. */
  message: string;
}
/**
 * A failure to SAVE the thread (the turn itself succeeded). Distinct from
 * {@link TurnError}: the answer is on screen and correct — what failed is the
 * write, so the message the user must see is "this is not saved", not "the
 * answer failed".
 */
export interface PersistError {
  /** Human-readable, app-displayable reason. */
  message: string;
  /** The underlying rejection, for the app to log/inspect. */
  cause: unknown;
}
/** Default idle watchdog: a turn with no state change for this long is hung. */
export declare const DEFAULT_TURN_TIMEOUT_MS = 60000;
export interface UseAgentConversationOptions {
  /**
   * WHO the agent is — REQUIRED. Every message this hook folds is stamped with an
   * author: the turn's own speaker when the backend announced one (the `author`
   * event — a selected persona/element), this identity otherwise. There is no
   * anonymous fold, because a transcript that cannot say who spoke silently
   * attributes every answer to the app (og118 labelled Yodo's answers "og118" for
   * exactly as long as this was optional).
   */
  author: MessageAuthor;
  /** WHO the human is. Defaults to {@link DEFAULT_USER_AUTHOR}. */
  userAuthor?: MessageAuthor;
  /**
   * Controlled mode: when provided, the CONSUMER owns the visible thread. The
   * hook returns these verbatim as `conversation.messages` and stops folding —
   * `send` drives `agent.send(text)` but pushes no optimistic message and folds
   * no finished turn (the consumer maps its own transport into this transcript).
   * For workflow adapters whose single send yields many agent-handoff messages
   * (the 1-send -> 8+ messages case the single-turn fold cannot express; the
   * Activist OS canary that surfaced this). Mutually exclusive with
   * `initialMessages`/`conversationId`/`onMessagesChange` (those are bypassed —
   * the consumer owns persistence); if both `externalMessages` and
   * `initialMessages` are passed, `externalMessages` wins. Undefined =
   * uncontrolled (the hook owns the thread, byte-identical to before).
   */
  externalMessages?: ChatMessage[];
  /** Identity of the active conversation. When it changes, the thread re-hydrates. (Ignored in controlled mode.) */
  conversationId?: string | null;
  /** Messages to seed the thread with (the active conversation's stored transcript). (Ignored in controlled mode.) */
  initialMessages?: ChatMessage[];
  /**
   * Version of the seed (e.g. the stored record's `updatedAt`). When it changes
   * for the SAME `conversationId`, the thread re-hydrates from `initialMessages`
   * — how a message appended server-side by another writer reaches the visible
   * transcript without a reload. Skipped while a turn is streaming, and never
   * persisted back (a re-hydrate is not activity). (Ignored in controlled mode.)
   */
  seedVersion?: number | string;
  /**
   * Called when the thread changes from real activity (fold/revert) — a persist
   * hook. (Not called in controlled mode.)
   *
   * MAY be async: the hook awaits what it returns and surfaces a rejection as
   * {@link AgentConversation.persistError}. It used to be typed `=> void` while
   * consumers passed an async persist, so the promise was DISCARDED and a failed
   * save (a 413 for an oversized record, a dead network, a 500) died as an
   * unhandled rejection — the user saw the thread on screen, believed it was
   * saved, and lost it on reload. Silence is the one thing persistence may never do.
   *
   * `conversationId` is the conversation the thread belongs to — the one the
   * turn was SENT in, not whatever is active when the write happens.
   */
  onMessagesChange?: (messages: ChatMessage[], conversationId?: string) => void | Promise<void>;
  /**
   * Called when a turn is sent, with the conversation it was sent in — the
   * signal a library needs to keep that conversation active across a store
   * swap before its first save (og118 passes `lib.claimActive`).
   */
  onTurnStart?: (conversationId: string | undefined) => void;
  /**
   * Idle watchdog in ms: if the live turn's state does not change for this long
   * while streaming, the turn is declared failed (timeout). Measured since the
   * LAST turn-state change, not since send — a long-but-active turn (streaming
   * tokens, running steps) keeps resetting it and never trips. Pass a small
   * value in tests; `0` disables the watchdog. Defaults to 60s.
   */
  turnTimeoutMs?: number;
  /**
   * Claim a specific error class as app-handled (see {@link AppHandledError}).
   * Such a failure still reverts the optimistic message but is NOT surfaced as a
   * generic `turnError` — the app renders its own UI for it. Timeouts ignore this.
   */
  isAppHandledError?: AppHandledError;
}
export interface AgentConversation {
  /** The visible thread of completed turns (user + assistant), in send order. */
  messages: ChatMessage[];
  /** The current/live turn's reduced state (for the in-flight glass-box). */
  turn: AgentTurnState;
  /**
   * The agent's own identity — who the live turn is attributed to until the
   * backend names a different speaker (`turn.author`). The surface reads it from
   * here, so the consumer declares the author once, at the hook.
   */
  author: MessageAuthor;
  /**
   * Whether a turn is actively streaming. This is the CONVERSATION's view, not
   * the transport's: once the watchdog declares a turn hung, this is false even
   * if the underlying `agent.isStreaming` is still stuck true — so the surface
   * leaves the "thinking…" state and can render the recoverable error instead.
   */
  isStreaming: boolean;
  /** A recoverable failure of the last turn (timeout/stream), or null. */
  turnError: TurnError | null;
  /**
   * The last turn settled WITHOUT its answer because the engine is still working
   * (`deferred`): the answer lands in the thread out of band. A shell shows this
   * as a waiting notice, never as an error — there is nothing to retry.
   */
  turnNotice: TurnNotice | null;
  /** Clear the waiting notice. */
  dismissNotice: () => void;
  /**
   * The thread could not be SAVED (the turn itself succeeded), or null. A shell
   * MUST surface this: the alternative is a user who trusts a thread that is not
   * there. Recover with {@link retryPersist}.
   */
  persistError: PersistError | null;
  /** Retry saving the current thread. No-op when there is nothing pending. */
  retryPersist: () => void;
  /** Clear the persist error without retrying (the thread stays unsaved). */
  dismissPersistError: () => void;
  /**
   * The text of a turn that FAILED, reverted out of the thread — the shell puts
   * it back in the composer so the user does not lose what they wrote. Null when
   * nothing is pending recovery.
   */
  unsentText: string | null;
  /**
   * The IMAGES of that same failed turn. Recovery has to carry the whole message,
   * not just its words: a send clears the composer drafts optimistically, so
   * handing back only the text left the pictures nowhere — the user saw their
   * prompt return and re-sent it, silently, without the images. Null when there
   * is nothing pending recovery.
   */
  unsentImages: MessageImage[] | null;
  /**
   * Called by the shell once it has restored `unsentText` AND `unsentImages`
   * into the composer.
   */
  clearUnsent: () => void;
  /**
   * Whether {@link send} would accept a turn right now — the ONE predicate a
   * composer gates on. It follows the transport, not {@link isStreaming}: after a
   * watchdog timeout the transport may still be busy, and `send` would refuse.
   */
  canSend: boolean;
  /** Send a message: pushes it optimistically, then drives the agent turn.
   * `images` attaches vision input (OG118-IMAGE-UPLOAD-1); an image-only send
   * (empty text, ≥1 image) is valid — the picture IS the message.
   * @returns whether the turn went out; a shell clears its composer only on `true`. */
  send: (text: string, images?: MessageImage[]) => boolean;
  /** Like send, but resolves with the assistant's final text (RESONANCE voice turns). */
  sendAndAwait: (text: string) => Promise<string>;
  /**
   * Cancel the streaming turn at the user's request. Present only when the
   * transport supports {@link AgentHook.abort} — a surface renders its stop
   * affordance off this being defined, never off `isStreaming` alone.
   *
   * A user stop is NOT a failure: the partial text the assistant already wrote
   * is folded into the thread (ChatGPT parity) and the optimistic user message
   * stays. That behavior is not re-implemented here — aborting drops
   * `isStreaming` without an error event, so the existing fold effect settles
   * the turn on its own.
   */
  stop?: () => void;
  /** Re-send the last user text after a failure. No-op if there is nothing to retry. */
  retry: () => void;
  /** Clear the current turnError without re-sending (the optimistic msg is already reverted). */
  dismissError: () => void;
  /** Clear the whole thread and reset the underlying turn/session. */
  newConversation: () => void;
}
export declare function useAgentConversation(agent: AgentHook, options: UseAgentConversationOptions): AgentConversation;