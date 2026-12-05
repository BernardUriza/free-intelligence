// src/voice/createAudioPlayer.ts
/**
* Clamp an absolute seek target to the valid range. When duration is unknown
* (0, metadata not loaded yet) we still forbid negative seeks but allow any
* forward value — the element re-clamps once metadata arrives. Pure + exported
* so the clamping rule is unit-tested without a player.
*/
function clampSeekTarget(seconds, duration) {
	if (!Number.isFinite(seconds)) return 0;
	const lowerBounded = Math.max(0, seconds);
	if (Number.isFinite(duration) && duration > 0) return Math.min(lowerBounded, duration);
	return lowerBounded;
}
const INITIAL = {
	status: "idle",
	isPlaying: false,
	isLoading: false,
	error: null,
	currentSrc: null,
	duration: 0,
	currentTime: 0
};
function defaultCreateElement() {
	if (typeof Audio === "undefined") throw new Error("createAudioPlayer: no Audio constructor available. Run in a browser, or inject `createElement` for non-DOM environments/tests.");
	return new Audio();
}
/** Is this source a Blob the engine must object-URL (and later revoke)? */
function isBlob(source) {
	return typeof Blob !== "undefined" && source instanceof Blob;
}
function createAudioPlayer(options = {}) {
	const { createElement = defaultCreateElement, createObjectURL = (blob) => URL.createObjectURL(blob), revokeObjectURL = (url) => URL.revokeObjectURL(url), onError, onEnded } = options;
	let state = { ...INITIAL };
	let el = null;
	/** The object URL the engine created and is responsible for revoking. */
	let ownedUrl = null;
	let disposed = false;
	const listeners = /* @__PURE__ */ new Set();
	function emit() {
		for (const l of listeners) l();
	}
	function setState(patch) {
		state = {
			...state,
			...patch
		};
		emit();
	}
	const onLoadedMetadata = () => {
		setState({
			isLoading: false,
			duration: Number.isFinite(el?.duration) ? el.duration : 0
		});
	};
	const onTimeUpdate = () => {
		if (el) setState({ currentTime: el.currentTime });
	};
	const onPlaying = () => {
		setState({
			status: "playing",
			isPlaying: true,
			isLoading: false,
			error: null
		});
	};
	const onPause = () => {
		if (state.status !== "idle" && state.status !== "error") setState({
			status: "paused",
			isPlaying: false
		});
	};
	const onEndedEvt = () => {
		setState({
			status: "idle",
			isPlaying: false,
			currentTime: 0
		});
		onEnded?.();
	};
	const onErrorEvt = () => {
		const err = /* @__PURE__ */ new Error("audio element error");
		setState({
			status: "error",
			isPlaying: false,
			isLoading: false,
			error: err
		});
		onError?.(err, "audioPlayer:element");
	};
	function ensureElement() {
		if (el) return el;
		el = createElement();
		el.addEventListener("loadedmetadata", onLoadedMetadata);
		el.addEventListener("timeupdate", onTimeUpdate);
		el.addEventListener("playing", onPlaying);
		el.addEventListener("play", onPlaying);
		el.addEventListener("pause", onPause);
		el.addEventListener("ended", onEndedEvt);
		el.addEventListener("error", onErrorEvt);
		return el;
	}
	function releaseOwnedUrl() {
		if (ownedUrl) {
			revokeObjectURL(ownedUrl);
			ownedUrl = null;
		}
	}
	function load(source) {
		if (disposed) {
			disposed = false;
			el = null;
		}
		const element = ensureElement();
		releaseOwnedUrl();
		let url;
		if (isBlob(source)) {
			url = createObjectURL(source);
			ownedUrl = url;
		} else url = source.url;
		element.src = url;
		element.load();
		setState({
			status: "loading",
			isLoading: true,
			isPlaying: false,
			error: null,
			currentSrc: url,
			currentTime: 0,
			duration: 0
		});
	}
	async function play() {
		if (disposed || !el) return;
		try {
			await el.play();
			setState({
				status: "playing",
				isPlaying: true,
				error: null
			});
		} catch (error) {
			setState({
				status: "error",
				isPlaying: false,
				error: error instanceof Error ? error : new Error(String(error))
			});
			onError?.(error, "audioPlayer:play");
		}
	}
	function pause() {
		if (disposed || !el) return;
		el.pause();
		setState({
			status: "paused",
			isPlaying: false
		});
	}
	function stop() {
		if (disposed || !el) return;
		el.pause();
		el.currentTime = 0;
		el.src = "";
		releaseOwnedUrl();
		setState({
			status: "idle",
			isPlaying: false,
			isLoading: false,
			currentSrc: null,
			currentTime: 0
		});
	}
	async function toggle() {
		if (state.isPlaying) {
			pause();
			return;
		}
		await play();
	}
	function seek(seconds) {
		if (disposed || !el) return;
		const target = clampSeekTarget(seconds, state.duration);
		el.currentTime = target;
		setState({ currentTime: target });
	}
	function seekBy(deltaSeconds) {
		if (disposed || !el) return;
		seek((Number.isFinite(el.currentTime) ? el.currentTime : state.currentTime) + deltaSeconds);
	}
	function dispose() {
		if (disposed) return;
		disposed = true;
		if (el) {
			el.pause();
			el.removeEventListener("loadedmetadata", onLoadedMetadata);
			el.removeEventListener("timeupdate", onTimeUpdate);
			el.removeEventListener("playing", onPlaying);
			el.removeEventListener("play", onPlaying);
			el.removeEventListener("pause", onPause);
			el.removeEventListener("ended", onEndedEvt);
			el.removeEventListener("error", onErrorEvt);
		}
		releaseOwnedUrl();
		listeners.clear();
	}
	return {
		getState: () => state,
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		load,
		play,
		pause,
		stop,
		toggle,
		seek,
		seekBy,
		dispose
	};
}
export { clampSeekTarget, createAudioPlayer };

//# sourceMappingURL=createAudioPlayer.js.map