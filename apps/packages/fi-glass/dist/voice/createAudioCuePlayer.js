// src/voice/createAudioCuePlayer.ts
function createAudioCuePlayer(assets, options = {}) {
	const { volume = .6 } = options;
	let ctx = null;
	let gain = null;
	const buffers = /* @__PURE__ */ new Map();
	const loops = /* @__PURE__ */ new Map();
	const oneShots = /* @__PURE__ */ new Set();
	function ensureContext() {
		if (typeof window === "undefined") return null;
		if (!ctx) {
			const Ctor = window.AudioContext || window.webkitAudioContext;
			if (!Ctor) return null;
			ctx = new Ctor();
			gain = ctx.createGain();
			gain.gain.value = volume;
			gain.connect(ctx.destination);
		}
		if (ctx.state === "suspended") ctx.resume();
		return ctx;
	}
	async function preload() {
		const c = ensureContext();
		if (!c) return;
		const entries = Object.entries(assets);
		await Promise.all(entries.map(async ([name, url]) => {
			if (buffers.has(name)) return;
			try {
				const arr = await (await fetch(url)).arrayBuffer();
				buffers.set(name, await c.decodeAudioData(arr));
			} catch (e) {
				console.warn(`[resonance] cue preload failed: ${name}`, e);
			}
		}));
	}
	function source(name, loop) {
		const c = ensureContext();
		const buf = buffers.get(name);
		if (!c || !gain || !buf) return null;
		const src = c.createBufferSource();
		src.buffer = buf;
		src.loop = loop;
		src.connect(gain);
		return src;
	}
	function stopLoop(cue) {
		const src = loops.get(cue);
		if (!src) return;
		loops.delete(cue);
		try {
			src.stop();
		} catch {}
	}
	return {
		preload,
		resume: async () => {
			const c = ensureContext();
			if (c && c.state === "suspended") await c.resume();
			return c?.state ?? "none";
		},
		playOnce: (cue) => {
			const src = source(cue, false);
			if (!src) return;
			oneShots.add(src);
			src.onended = () => oneShots.delete(src);
			try {
				src.start();
			} catch {
				oneShots.delete(src);
			}
		},
		playLoop: (cue) => {
			if (loops.has(cue)) return;
			const src = source(cue, true);
			if (!src) return;
			loops.set(cue, src);
			try {
				src.start();
			} catch {
				loops.delete(cue);
			}
		},
		stopLoop,
		stopAll: () => {
			for (const cue of [...loops.keys()]) stopLoop(cue);
			for (const src of [...oneShots]) try {
				src.stop();
			} catch {}
			oneShots.clear();
		},
		dispose: () => {
			for (const cue of [...loops.keys()]) stopLoop(cue);
			for (const src of [...oneShots]) try {
				src.stop();
			} catch {}
			oneShots.clear();
			buffers.clear();
			ctx?.close();
			ctx = null;
			gain = null;
		}
	};
}
export { createAudioCuePlayer };

//# sourceMappingURL=createAudioCuePlayer.js.map