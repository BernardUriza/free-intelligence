/** Append `<style id={id}>` with `css` to the document head once; no-op on the server or if already present. */
export function ensureStyleSheet(id: string, css: string): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(id)) return;
  const el = document.createElement('style');
  el.id = id;
  el.textContent = css;
  document.head.appendChild(el);
}
