// src/voice/audioArtifact.ts
const AUDIO_QUEUE_DEFAULTS = {
	maxItems: 10,
	maxBytes: 52428800,
	maxBytesPerItem: 0xa00000
};
function makeArtifactId() {
	return `audio-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
function isPending(a) {
	return a.state !== "transcribed" && a.state !== "archived" && a.state !== "deleted";
}
function isTerminal(a) {
	return a.state === "transcribed" || a.state === "archived" || a.state === "deleted";
}
function artifactLabel(state) {
	return {
		recording: "Grabando",
		paused: "En pausa",
		stopping: "Guardando...",
		saved: "Guardado",
		queued: "En cola",
		uploading: "Subiendo",
		transcribing: "Transcribiendo",
		transcribed: "Transcrito",
		archived: "Enviado",
		failed: "Falló",
		deleted: "Eliminado"
	}[state];
}
function formatArtifactSize(bytes) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / 1048576).toFixed(1)} MB`;
}
function formatArtifactDuration(ms) {
	if (!ms) return "--:--";
	const s = Math.floor(ms / 1e3);
	const m = Math.floor(s / 60);
	return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
export { AUDIO_QUEUE_DEFAULTS, artifactLabel, formatArtifactDuration, formatArtifactSize, isPending, isTerminal, makeArtifactId };

//# sourceMappingURL=audioArtifact.js.map