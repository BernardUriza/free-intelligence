// src/voice/AudioQueueStore.ts
const DEFAULT_DB_NAME = "free-intelligence-audio-queue";
const DEFAULT_STORE_NAME = "audio-artifacts";
const DB_VERSION = 1;
const CREATED_AT_INDEX = "by_createdAt";
function unavailable() {
	return typeof indexedDB === "undefined";
}
function unavailableError() {
	return /* @__PURE__ */ new Error("AudioQueueStore: IndexedDB is not available (SSR or storage disabled).");
}
var AudioQueueStore = class {
	dbName;
	storeName;
	dbPromise = null;
	constructor(opts = {}) {
		this.dbName = opts.dbName ?? DEFAULT_DB_NAME;
		this.storeName = opts.storeName ?? DEFAULT_STORE_NAME;
	}
	open() {
		if (unavailable()) return Promise.reject(unavailableError());
		if (!this.dbPromise) this.dbPromise = new Promise((resolve, reject) => {
			const req = indexedDB.open(this.dbName, DB_VERSION);
			req.onupgradeneeded = () => {
				const db = req.result;
				if (!db.objectStoreNames.contains(this.storeName)) db.createObjectStore(this.storeName, { keyPath: "id" }).createIndex(CREATED_AT_INDEX, "createdAt", { unique: false });
			};
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => reject(req.error ?? /* @__PURE__ */ new Error("AudioQueueStore: open failed"));
		});
		return this.dbPromise;
	}
	async run(mode, makeRequest) {
		const db = await this.open();
		return new Promise((resolve, reject) => {
			const req = makeRequest(db.transaction(this.storeName, mode).objectStore(this.storeName));
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => reject(req.error ?? /* @__PURE__ */ new Error("AudioQueueStore: request failed"));
		});
	}
	async list() {
		return this.run("readonly", (s) => s.getAll());
	}
	async get(id) {
		return await this.run("readonly", (s) => s.get(id)) ?? null;
	}
	async put(artifact) {
		await this.run("readwrite", (s) => s.put(artifact));
	}
	async updateMeta(id, patch) {
		const existing = await this.get(id);
		if (!existing) return;
		await this.put({
			...existing,
			...patch,
			id,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		});
	}
	async delete(id) {
		await this.run("readwrite", (s) => s.delete(id));
	}
	async clear() {
		await this.run("readwrite", (s) => s.clear());
	}
};
export { AudioQueueStore };

//# sourceMappingURL=AudioQueueStore.js.map