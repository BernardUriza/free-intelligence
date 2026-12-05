// src/voice/resonanceCuePolicy.ts
function resonanceCuePolicy(input) {
	const { previousState, nextState, event } = input;
	if (event === "call.ended" || event === "error.fatal" || nextState === "ended") return [{ type: "stopAll" }];
	const actions = [];
	const wasProcessing = previousState === "transcribing" || previousState === "thinking";
	const isProcessing = nextState === "transcribing" || nextState === "thinking";
	if (!wasProcessing && isProcessing) actions.push({
		type: "playLoop",
		cue: "thinking"
	});
	if (wasProcessing && !isProcessing) actions.push({
		type: "stopLoop",
		cue: "thinking"
	});
	if (event === "user.speech.ended") actions.push({
		type: "playOnce",
		cue: "crystalline"
	});
	if (event === "assistant.speech.completed") actions.push({
		type: "playOnce",
		cue: "ready"
	});
	return actions;
}
export { resonanceCuePolicy };

//# sourceMappingURL=resonanceCuePolicy.js.map