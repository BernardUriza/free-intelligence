"use client";
import { useEffect, useEffectEvent, useInsertionEffect, useMemo, useRef, useState } from "react";
import { organizeConversationSummaries } from "@free-intelligence/core";
import { FI_MOBILE_QUERY } from "../theme/breakpoints.js";
import { glassTokens } from "../theme/glass-tokens.generated.js";
import { ensureTouchTargetStyle, withTouchTarget } from "../shell/touchTarget.js";
import { ensureStyleSheet } from "../style/ensureStyleSheet.js";
import { jsx, jsxs } from "react/jsx-runtime";
// src/conversation/ConversationArchiveDialog.tsx
const DEFAULT_LABELS = {
	title: "Archivar chats",
	selectAll: "Seleccionar todos",
	selectNone: "Quitar selección",
	cancel: "Cancelar",
	archive: (n) => n === 1 ? "Archivar 1 chat" : `Archivar ${n} chats`,
	failed: (failed, total) => `${failed} de ${total} no se pudieron archivar. Los que fallaron siguen marcados: vuelve a intentarlo.`,
	empty: "No hay chats para archivar."
};
const FI_ARCHIVE_DIALOG_CLASS = "fi-archive-dialog";
const STYLE_ID = "fi-archive-dialog-style";
const CSS = `
.${FI_ARCHIVE_DIALOG_CLASS} {
  width: min(30rem, calc(100vw - 1.5rem));
  max-height: min(36rem, calc(100dvh - 3rem));
  padding: 0;
  border: 1px solid var(--glass-chat-surface-border, ${glassTokens.surfaceBorder});
  border-radius: 16px;
  background: var(--fi-archive-dialog-bg, ${glassTokens.bgMid});
  color: var(--glass-chat-text, ${glassTokens.text});
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.5);
}
.${FI_ARCHIVE_DIALOG_CLASS}[open] {
  display: flex;
  flex-direction: column;
}
.${FI_ARCHIVE_DIALOG_CLASS}::backdrop {
  background: rgba(2, 6, 23, 0.6);
  backdrop-filter: blur(4px);
}
.fi-archive-dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1rem 1rem 0.5rem;
}
.fi-archive-dialog-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}
.fi-archive-dialog-toggle,
.fi-archive-dialog-cancel {
  padding: 0.45rem 0.75rem;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--glass-chat-text-muted, ${glassTokens.textMuted});
  font-size: 0.82rem;
  cursor: pointer;
}
.fi-archive-dialog-toggle:hover,
.fi-archive-dialog-cancel:hover {
  background: var(--fi-sidebar-item-hover-bg, ${glassTokens.itemHover});
  color: var(--glass-chat-text, ${glassTokens.text});
}
.fi-archive-dialog-list {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 0 0.5rem;
  overflow-y: auto;
  list-style: none;
}
.fi-archive-dialog-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: var(--fi-touch-target, 44px);
  padding: 0.4rem 0.5rem;
  border-radius: 10px;
  cursor: pointer;
}
.fi-archive-dialog-row:hover {
  background: var(--fi-sidebar-item-hover-bg, ${glassTokens.itemHover});
}
.fi-archive-dialog-row input {
  flex-shrink: 0;
  width: 1.1rem;
  height: 1.1rem;
  accent-color: var(--fi-accent, ${glassTokens.accent});
}
.fi-archive-dialog-row-body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.fi-archive-dialog-row-title {
  overflow: hidden;
  font-size: 0.9rem;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.fi-archive-dialog-row-meta {
  font-size: 0.75rem;
  color: var(--fi-sidebar-item-meta-color, ${glassTokens.itemMeta});
}
.fi-archive-dialog-empty {
  padding: 1.5rem 1rem;
  color: var(--glass-chat-text-muted, ${glassTokens.textMuted});
}
.fi-archive-dialog-error {
  margin: 0.5rem 1rem 0;
  font-size: 0.82rem;
  color: var(--fi-sidebar-item-danger, ${glassTokens.danger});
}
.fi-archive-dialog-foot {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--glass-chat-surface-border, ${glassTokens.surfaceBorder});
}
.fi-archive-dialog-confirm {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 10px;
  background: var(--fi-accent, ${glassTokens.accent});
  color: var(--fi-archive-dialog-confirm-text, ${glassTokens.authorAgentText});
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
.fi-archive-dialog-confirm:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
@media ${FI_MOBILE_QUERY} {
  .${FI_ARCHIVE_DIALOG_CLASS} {
    width: 100vw;
    max-width: 100vw;
    height: 100dvh;
    max-height: 100dvh;
    margin: 0;
    border: none;
    border-radius: 0;
    padding-top: env(safe-area-inset-top, 0px);
  }
}
`;
/** Inject the idempotent archive-dialog stylesheet (no-op on the server / if already present). */
function ensureArchiveDialogStyle() {
	ensureTouchTargetStyle();
	ensureStyleSheet(STYLE_ID, CSS);
}
const initialSelection = (conversations) => new Set(conversations.filter((c) => !c.pinnedAt).map((c) => c.id));
function ConversationArchiveDialog({ open, conversations: given, onArchive, onClose, renderMeta, labels: labelOverrides }) {
	useInsertionEffect(() => {
		ensureArchiveDialogStyle();
	}, []);
	const labels = {
		...DEFAULT_LABELS,
		...labelOverrides
	};
	const conversations = useMemo(() => {
		const { pinned, active, archived } = organizeConversationSummaries(given);
		return [
			...pinned,
			...active,
			...archived
		];
	}, [given]);
	const dialogRef = useRef(null);
	const [selected, setSelected] = useState(() => initialSelection(conversations));
	const [busy, setBusy] = useState(false);
	const [failure, setFailure] = useState(null);
	const seedSelection = useEffectEvent(() => {
		setSelected(initialSelection(conversations));
		setFailure(null);
	});
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		if (open && !dialog.open) {
			seedSelection();
			dialog.showModal();
		} else if (!open && dialog.open) dialog.close();
	}, [open]);
	const selectedIds = conversations.filter((c) => selected.has(c.id)).map((c) => c.id);
	const allSelected = conversations.length > 0 && selectedIds.length === conversations.length;
	const toggle = (id) => setSelected((prev) => {
		const next = new Set(prev);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		return next;
	});
	const confirm = async () => {
		const ids = selectedIds;
		if (ids.length === 0) return;
		setBusy(true);
		setFailure(null);
		const failed = await onArchive(ids);
		setBusy(false);
		if (failed.length === 0) {
			onClose();
			return;
		}
		setSelected(new Set(failed));
		setFailure({
			failed: failed.length,
			total: ids.length
		});
	};
	return /* @__PURE__ */ jsxs("dialog", {
		ref: dialogRef,
		className: FI_ARCHIVE_DIALOG_CLASS,
		"aria-labelledby": "fi-archive-dialog-title",
		onCancel: (e) => {
			e.preventDefault();
			if (!busy) onClose();
		},
		onClick: (e) => {
			if (e.target === e.currentTarget && !busy) onClose();
		},
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "fi-archive-dialog-head",
				children: [/* @__PURE__ */ jsx("h2", {
					id: "fi-archive-dialog-title",
					className: "fi-archive-dialog-title",
					children: labels.title
				}), conversations.length > 0 && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: withTouchTarget("fi-archive-dialog-toggle"),
					onClick: () => setSelected(allSelected ? /* @__PURE__ */ new Set() : new Set(conversations.map((c) => c.id))),
					disabled: busy,
					children: allSelected ? labels.selectNone : labels.selectAll
				})]
			}),
			conversations.length === 0 ? /* @__PURE__ */ jsx("p", {
				className: "fi-archive-dialog-empty",
				children: labels.empty
			}) : /* @__PURE__ */ jsx("ul", {
				className: "fi-archive-dialog-list",
				children: conversations.map((c) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs("label", {
					className: "fi-archive-dialog-row",
					children: [/* @__PURE__ */ jsx("input", {
						type: "checkbox",
						checked: selected.has(c.id),
						onChange: () => toggle(c.id),
						disabled: busy
					}), /* @__PURE__ */ jsxs("span", {
						className: "fi-archive-dialog-row-body",
						children: [/* @__PURE__ */ jsx("span", {
							className: "fi-archive-dialog-row-title",
							children: c.title
						}), renderMeta && /* @__PURE__ */ jsx("span", {
							className: "fi-archive-dialog-row-meta",
							children: renderMeta(c)
						})]
					})]
				}) }, c.id))
			}),
			failure && /* @__PURE__ */ jsx("p", {
				className: "fi-archive-dialog-error",
				role: "alert",
				children: labels.failed(failure.failed, failure.total)
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "fi-archive-dialog-foot",
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: withTouchTarget("fi-archive-dialog-cancel"),
					onClick: onClose,
					disabled: busy,
					children: labels.cancel
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: withTouchTarget("fi-archive-dialog-confirm"),
					onClick: () => void confirm(),
					disabled: busy || selectedIds.length === 0,
					children: labels.archive(selectedIds.length)
				})]
			})
		]
	});
}
export { ConversationArchiveDialog, FI_ARCHIVE_DIALOG_CLASS, ensureArchiveDialogStyle };

//# sourceMappingURL=ConversationArchiveDialog.js.map