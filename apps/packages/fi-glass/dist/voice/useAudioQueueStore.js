"use client";
import { useMemo } from "react";
import { scopedStoreName } from "../identity/scopedStore.js";
import { AudioQueueStore } from "./AudioQueueStore.js";
// src/voice/useAudioQueueStore.ts
/**
* useAudioQueueStore — an identity-scoped durable audio queue.
*
* Returns an `AudioQueueStore` whose IndexedDB database is partitioned by the
* authenticated identity (the auth principal's `sub`), memoized so the instance is
* stable per identity. A different account signing in on the same browser gets a
* different database — so one user's recorded audio drafts never surface in
* another user's queue. A null identity keeps the original shared database.
*
* The audio-queue twin of `useIndexedDBConversationLibrary`: both close the
* og118 shared-device leak by scoping the local store to the signed-in account.
*/
const BASE_DB_NAME = "free-intelligence-audio-queue";
function useAudioQueueStore(identityKey, options = {}) {
	const { storeName } = options;
	return useMemo(() => new AudioQueueStore({
		dbName: scopedStoreName(BASE_DB_NAME, identityKey),
		storeName
	}), [identityKey, storeName]);
}
export { useAudioQueueStore };

//# sourceMappingURL=useAudioQueueStore.js.map