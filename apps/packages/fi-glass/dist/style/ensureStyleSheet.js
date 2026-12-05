// src/style/ensureStyleSheet.ts
/** Append `<style id={id}>` with `css` to the document head once; no-op on the server or if already present. */
function ensureStyleSheet(id, css) {
	if (typeof document === "undefined") return;
	if (document.getElementById(id)) return;
	const el = document.createElement("style");
	el.id = id;
	el.textContent = css;
	document.head.appendChild(el);
}
export { ensureStyleSheet };

//# sourceMappingURL=ensureStyleSheet.js.map