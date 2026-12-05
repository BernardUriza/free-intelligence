/**
 * AgentTurnState — the reduced state the fi-glass agent panels render, plus the
 * pure `applyAgentEvent` reducer that derives it from the wire stream.
 *
 * The reducer is pure (no React, no transport, no I/O) so every app reuses the
 * same event→state logic and only supplies the transport that produces the
 * AgentStreamEvent stream. Immutable: every event returns a new state object.
 */
import { AgentMeta, AgentStreamEvent, GuardRejection, MessageAuthor, StepStatus, ToolCall } from "./events.js";
/** One step of the declared plan, enriched with live status. */
export interface PlanStep {
  label: string;
  status: StepStatus;
  summary?: string;
  error?: string;
  /** Free-text annotation from note_step (carried by the step_noted event). */
  note?: string;
}
/** Terminal verdict of a whole plan (finalize_plan / cancel_plan). */
export type PlanOutcome = 'completed' | 'failed' | 'cancelled';
/** The agent's declared plan. Guard-as-quality: rejection is woven in here. */
export interface AgentPlan {
  steps: PlanStep[];
  /** Set when a guard blocks; cleared when a fresh plan is declared. */
  rejection?: GuardRejection | null;
  /**
   * Set when the agent restructures the plan mid-turn (plan_amended). 'replan'
   * is then followed by a fresh `plan` event that reseeds steps and clears this.
   */
  amended?: 'insert' | 'replan' | null;
  /** Terminal plan verdict once finalize_plan / cancel_plan settles it. */
  outcome?: PlanOutcome | null;
}
export type AgentTurnStatus = 'thinking' | 'streaming' | 'done' | 'error';
/** The full reduced state of one agentic turn. */
export interface AgentTurnState {
  plan: AgentPlan | null;
  steps: ToolCall[];
  text: string;
  /** Evidence references (e.g. source URLs). App-agnostic name. */
  sources: string[];
  /**
   * Emoji the speaker reacted to the turn with (`result.reactions`). Empty on
   * every turn from an engine without a reaction vocabulary. See
   * `ChatMessage.reactions` for why this is a field and not text.
   */
  reactions: string[];
  meta: AgentMeta | null;
  /**
   * WHO is answering this turn, once the backend announces it (`author` event).
   * null means the backend never named a speaker — the shell then attributes the
   * turn to the agent's default author, which it must supply. See
   * {@link MessageAuthor}.
   */
  author: MessageAuthor | null;
  /**
   * How many signs of life the backend has sent while the turn was QUIET (bare
   * `ping` frames). A shell's idle watchdog re-arms on this: a healthy turn can
   * be silent for a long time (a proxied engine answers in one shot; a model
   * thinks before its first token), and killing it throws away what the user
   * wrote. A counter, not a timestamp — the reducer stays pure.
   */
  heartbeats: number;
  /**
   * True once the backend released this turn WITHOUT an answer because the
   * engine was still working (`deferred` frame). The answer arrives in the
   * thread out of band; the turn settles empty and a shell shows a waiting notice.
   */
  deferred: boolean;
  status: AgentTurnStatus;
  errorMessage?: string;
}
/** A fresh, empty turn — call at the start of each agentic turn. */
export declare function initialAgentTurnState(): AgentTurnState;
/**
 * Pure reducer: apply one wire event to the turn state, returning a new state.
 *
 * Mirrors the universal turn lifecycle; an app's hook feeds it the events its
 * transport produces. Unknown/transport-only events (`open`) pass through
 * untouched.
 */
export declare function applyAgentEvent(state: AgentTurnState, event: AgentStreamEvent): AgentTurnState;