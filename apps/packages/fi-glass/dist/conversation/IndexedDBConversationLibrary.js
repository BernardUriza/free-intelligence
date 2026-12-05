import { summarizeConversation } from "@free-intelligence/core";
// src/conversation/IndexedDBConversationLibrary.ts
const DEFAULT_DB_NAME = "free-intelligence-conversations";
const DEFAULT_STORE_NAME = "conversations";
const DB_VERSION = 1;
const UPDATED_AT_INDEX = "by_updatedAt";
function indexedDBUnavailable() {
	return typeof indexedDB === "undefined";
}
function unavailableError() {
	return /* @__PURE__ */ new Error("IndexedDBConversationLibrary: IndexedDB is not available in this environment (server-side render or storage disabled). Use this adapter only in the browser.");
}
var IndexedDBConversationLibrary = class {
	dbName;
	storeName;
	dbPromise = null;
	constructor(options = {}) {
		this.dbName = options.dbName ?? DEFAULT_DB_NAME;
		this.storeName = options.storeName ?? DEFAULT_STORE_NAME;
	}
	/** Open (and lazily create) the database. Rejects clearly if unavailable. */
	open() {
		if (indexedDBUnavailable()) return Promise.reject(unavailableError());
		if (!this.dbPromise) this.dbPromise = new Promise((resolve, reject) => {
			const request = indexedDB.open(this.dbName, DB_VERSION);
			request.onupgradeneeded = () => {
				const db = request.result;
				if (!db.objectStoreNames.contains(this.storeName)) db.createObjectStore(this.storeName, { keyPath: "id" }).createIndex(UPDATED_AT_INDEX, "updatedAt", { unique: false });
			};
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error ?? /* @__PURE__ */ new Error("IndexedDB open failed"));
		});
		return this.dbPromise;
	}
	/** Run one request inside a transaction and resolve with its result. */
	async run(mode, makeRequest) {
		const db = await this.open();
		return new Promise((resolve, reject) => {
			const request = makeRequest(db.transaction(this.storeName, mode).objectStore(this.storeName));
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error ?? /* @__PURE__ */ new Error("IndexedDB request failed"));
		});
	}
	/** All conversations as light summaries, newest `updatedAt` first. */
	async list() {
		return (await this.run("readonly", (store) => store.getAll())).map(summarizeConversation).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
	}
	/** The full record for `id`, or `null` if none. */
	async get(id) {
		return await this.run("readonly", (store) => store.get(id)) ?? null;
	}
	/** Insert or replace a record by its `id`. */
	async put(record) {
		await this.run("readwrite", (store) => store.put(record));
	}
	/** Remove the record for `id` (no-op if absent). */
	async delete(id) {
		await this.run("readwrite", (store) => store.delete(id));
	}
	/** Remove every stored conversation. */
	async clear() {
		await this.run("readwrite", (store) => store.clear());
	}
};
export { IndexedDBConversationLibrary };

//# sourceMappingURL=IndexedDBConversationLibrary.js.map