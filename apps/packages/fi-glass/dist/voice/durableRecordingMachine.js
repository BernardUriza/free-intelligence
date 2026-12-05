import { isPending } from "./audioArtifact.js";
// src/voice/durableRecordingMachine.ts
/**
* Whether the durable queue is full. Extracted from the effect that had it
* inline behind `store.list()`, so the policy is decidable — and testable —
* without an IndexedDB round-trip.
*
* Counts only PENDING artifacts: an archived or deleted one still occupies
* IndexedDB but must not block a new recording.
*/
function isQueueAtCapacity(artifacts, policy) {
	const pending = artifacts.filter(isPending);
	const totalBytes = pending.reduce((sum, a) => sum + a.size, 0);
	return pending.length >= policy.maxItems || totalBytes >= policy.maxBytes;
}
export { isQueueAtCapacity };

//# sourceMappingURL=durableRecordingMachine.js.map