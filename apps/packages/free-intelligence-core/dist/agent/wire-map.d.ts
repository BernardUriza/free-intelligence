/**
 * fi-runner wire frame → core {@link AgentStreamEvent}, or null to drop it.
 *
 * The wire is `contracts/agent-events.schema.json`; the app-level event is what
 * {@link applyAgentEvent} reduces. This mapping lived in og118's transport hook
 * and every other consumer of the stream (the iPhone, the next shell) had to
 * rewrite it. It is substrate: one mapping, checked against the same vectors
 * the native client replays (`contracts/agent-turn.vectors.json`).
 *
 * @param frame one decoded SSE `data:` payload
 * @returns the core event, or null for a frame this layer has no use for
 */
import { AgentStreamEvent } from "./events.js";
export declare function fromWireEvent(frame: unknown): AgentStreamEvent | null;