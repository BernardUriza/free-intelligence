import { resonanceCuePolicy } from "./resonanceCuePolicy.js";
// src/voice/resonanceCueController.ts
/**
* resonanceCueController — applies resonanceCuePolicy decisions to a CuePlayer,
* with the guarantees Web Audio alone can't give: playLoop is idempotent (one
* thinking source, never two), playOnce dedupes by eventId (a re-render of the
* same transition can't double-fire), and stopAll is safe to call any number of
* times. The controller knows the policy; the player only knows Web Audio.
*
* Lifecycle: one controller per call session (startCall makes/reset()s it). On
* teardown the wrapper calls stopAll() — and the policy also emits stopAll on the
* terminal transition — so no cue can outlive the call.
*/
function createResonanceCueController(player) {
	const activeLoops = /* @__PURE__ */ new Set();
	const playedOneShots = /* @__PURE__ */ new Set();
	function stopAll() {
		player.stopAll();
		activeLoops.clear();
	}
	function reset() {
		activeLoops.clear();
		playedOneShots.clear();
	}
	function applyTransition(input, eventId) {
		for (const action of resonanceCuePolicy(input)) switch (action.type) {
			case "playLoop":
				if (!activeLoops.has(action.cue)) {
					activeLoops.add(action.cue);
					player.playLoop(action.cue);
				}
				break;
			case "stopLoop":
				if (activeLoops.has(action.cue)) {
					activeLoops.delete(action.cue);
					player.stopLoop(action.cue);
				}
				break;
			case "playOnce": {
				const key = eventId ? `${eventId}:${action.cue}` : void 0;
				if (key && playedOneShots.has(key)) break;
				if (key) playedOneShots.add(key);
				player.playOnce(action.cue);
				break;
			}
			case "stopAll": stopAll();
		}
	}
	return {
		applyTransition,
		stopAll,
		reset
	};
}
export { createResonanceCueController };

//# sourceMappingURL=resonanceCueController.js.map