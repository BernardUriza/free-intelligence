"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createAudioPlayer } from "./createAudioPlayer.js";
import { useLatestRef } from "../shell/useLatestRef.js";
// src/voice/useAudioPlayer.ts
/**
* fi-glass · useAudioPlayer — React shell over the headless `createAudioPlayer`.
*
* Owns one controller per mount, subscribes the component to its state via
* useSyncExternalStore, and disposes it on unmount (so every owned object URL is
* revoked — no leaks even if the component dies mid-clip). The state machine and
* cleanup live in audioPlayer.ts; this file is just the React binding.
*
* Pairs with `useVoice` (synthesis) and `SpeakButton` (trigger): an app does
*   const { generateAudio, ... } = useVoice(adapter)   // text -> AudioSource
*   const player = useAudioPlayer()                     // AudioSource -> sound
* or, for the common case, feeds an AudioSource straight to `playSource`.
*/
function useAudioPlayer(opts = {}) {
	const cbRef = useLatestRef(opts);
	const [controller] = useState(() => createAudioPlayer({
		onError: (e, ctx) => cbRef.current.onError?.(e, ctx),
		onEnded: () => cbRef.current.onEnded?.(),
		...opts.deps
	}));
	useEffect(() => () => controller.dispose(), [controller]);
	return {
		...useSyncExternalStore(controller.subscribe, controller.getState, controller.getState),
		load: controller.load,
		play: controller.play,
		pause: controller.pause,
		stop: controller.stop,
		toggle: controller.toggle,
		seek: controller.seek,
		seekBy: controller.seekBy,
		playSource: async (source) => {
			controller.load(source);
			await controller.play();
		}
	};
}
export { useAudioPlayer };

//# sourceMappingURL=useAudioPlayer.js.map