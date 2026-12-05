// src/conversation/EphemeralConversationLibrary.ts
var EphemeralConversationLibrary = class {
	records = /* @__PURE__ */ new Map();
	async list() {
		return [...this.records.values()].map(({ messages: _messages, ...summary }) => summary).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
	}
	async get(id) {
		const found = this.records.get(id);
		return found ? structuredClone(found) : null;
	}
	async put(record) {
		this.records.set(record.id, structuredClone(record));
	}
	async delete(id) {
		this.records.delete(id);
	}
	async clear() {
		this.records.clear();
	}
};
export { EphemeralConversationLibrary };

//# sourceMappingURL=EphemeralConversationLibrary.js.map