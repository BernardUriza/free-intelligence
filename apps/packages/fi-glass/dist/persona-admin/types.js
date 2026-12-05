// src/persona-admin/types.ts
const defaultPersonaConfirm = async (message) => typeof window !== "undefined" && typeof window.confirm === "function" ? window.confirm(message) : false;
function errorMessage(err, fallback) {
	return err instanceof Error && err.message ? err.message : fallback;
}
export { defaultPersonaConfirm, errorMessage };

//# sourceMappingURL=types.js.map