// src/model-catalog/types.ts
const defaultModelCatalogConfirm = async (message) => typeof window !== "undefined" && typeof window.confirm === "function" ? window.confirm(message) : false;
const silentNotify = () => {};
function errorMessage(err, fallback) {
	return err instanceof Error && err.message ? err.message : fallback;
}
export { defaultModelCatalogConfirm, errorMessage, silentNotify };

//# sourceMappingURL=types.js.map