// src/voice/loadRecordRtc.ts
async function loadRecordRtc() {
	const mod = await import("recordrtc");
	const candidate = mod.default ?? mod.RecordRTC ?? mod;
	if (typeof candidate !== "function") throw new Error("RecordRTC is not available");
	return candidate;
}
export { loadRecordRtc };

//# sourceMappingURL=loadRecordRtc.js.map