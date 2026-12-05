// src/conversation/RemoteConversationLibrary.ts
var RemoteConversationLibrary = class RemoteConversationLibrary {
	baseUrl;
	headers;
	fetchImpl;
	constructor(options) {
		this.baseUrl = options.baseUrl.replace(/\/+$/, "");
		this.headers = options.headers ?? (() => ({}));
		this.fetchImpl = options.fetchImpl ?? fetch.bind(globalThis);
	}
	async request(method, path, body) {
		return await this.fetchImpl(`${this.baseUrl}${path}`, {
			method,
			headers: {
				...body !== void 0 ? { "Content-Type": "application/json" } : {},
				...this.headers()
			},
			...body !== void 0 ? { body: JSON.stringify(body) } : {}
		});
	}
	static async fail(operation, response) {
		throw new Error(`RemoteConversationLibrary.${operation} failed: HTTP ${response.status}`);
	}
	async list() {
		const response = await this.request("GET", "/conversations");
		if (!response.ok) await RemoteConversationLibrary.fail("list", response);
		return (await response.json()).conversations;
	}
	async get(id) {
		const response = await this.request("GET", `/conversations/${encodeURIComponent(id)}`);
		if (response.status === 404) return null;
		if (!response.ok) await RemoteConversationLibrary.fail("get", response);
		return await response.json();
	}
	async put(record) {
		const response = await this.request("PUT", `/conversations/${encodeURIComponent(record.id)}`, record);
		if (!response.ok) await RemoteConversationLibrary.fail("put", response);
	}
	/**
	* Send a metadata delta instead of the whole record.
	*
	* Implemented HERE and not on the IndexedDB adapter because this is the
	* adapter with a second writer: the same account on a phone and a desktop
	* both write this store. A whole-record `put` from whichever device holds the
	* older copy drops the flags it never knew about — the delta carries no
	* opinion about anything it does not name, so there is nothing to drop.
	*
	* Returns the server's merged record (it owns the merge), or `null` if the
	* conversation is gone — deleted from the other device, the same shape `get`
	* already reports.
	*/
	async patch(id, patch) {
		const response = await this.request("PATCH", `/conversations/${encodeURIComponent(id)}`, patch);
		if (response.status === 404) return null;
		if (!response.ok) await RemoteConversationLibrary.fail("patch", response);
		return await response.json();
	}
	async delete(id) {
		const response = await this.request("DELETE", `/conversations/${encodeURIComponent(id)}`);
		if (!response.ok) await RemoteConversationLibrary.fail("delete", response);
	}
	async clear() {
		const response = await this.request("DELETE", "/conversations");
		if (!response.ok) await RemoteConversationLibrary.fail("clear", response);
	}
};
export { RemoteConversationLibrary };

//# sourceMappingURL=RemoteConversationLibrary.js.map