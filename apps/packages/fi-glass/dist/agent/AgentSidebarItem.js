"use client";
import { useCallback, useRef, useState } from "react";
import { useTouchTargetStyle, withTouchTarget } from "../shell/touchTarget.js";
import { FI_ITEM_ACTION_CLASS, FI_ITEM_BODY_CLASS, FI_ITEM_TITLE_CLASS, FI_RESOURCE_RENAME_INPUT_CLASS, FI_SIDEBAR_ITEM_CLASS, useSidebarItemStyle } from "./sidebarItemStyle.js";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
// src/agent/AgentSidebarItem.tsx
/**
* fi-glass · sidebar/resource item primitives (B3-FIGLASS-SHELL-PRIMITIVES-1A).
*
* The shell anatomy that og118 hand-wrote twice (`og-chat-item` for conversations,
* `og-project-item` for projects — structural twins per the audit) lifted into the
* framework so og118/slate/paper render a selectable resource row with actions
* without re-authoring the skeleton. The framework owns the *anatomy* (row,
* selected/hover/keyboard, title/subtitle/meta slots, inline-rename state machine,
* destructive action revealed on hover/touch); the consumer owns the *meaning*
* (what the resource is, the copy, the handlers, the confirm).
*
* - {@link AgentSidebarItem} — the row (slots + selected/keyboard/hover).
* - {@link EditableResourceItem} — a row whose title edits in place (the #283
*   rename affordance, now framework-owned, with the same Enter/Escape/blur
*   contract — Escape's blur must not re-commit the discarded draft).
* - {@link ItemActionSlot} / {@link DestructiveActionSlot} — hover/touch-revealed
*   action buttons; the destructive variant tints danger and the consumer wires
*   its own confirm.
* - {@link useInlineRename} — the rename state machine on its own, for any surface
*   that needs in-place editing without the full row.
*/
function joinClasses(...parts) {
	return parts.filter(Boolean).join(" ");
}
function ItemActionSlot({ label, onActivate, disabled = false, danger = false, className, children }) {
	useTouchTargetStyle();
	const cls = withTouchTarget(joinClasses(FI_ITEM_ACTION_CLASS, danger && "fi-item-action--danger", className));
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		className: cls,
		"aria-label": label,
		disabled,
		onClick: (e) => {
			e.stopPropagation();
			if (!disabled) onActivate();
		},
		children
	});
}
function DestructiveActionSlot(props) {
	return /* @__PURE__ */ jsx(ItemActionSlot, {
		...props,
		danger: true
	});
}
function useInlineRename(value, onRename, { maxLength, emptyPolicy = "revert" } = {}) {
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState("");
	const cancelledRef = useRef(false);
	const start = useCallback(() => {
		cancelledRef.current = false;
		setDraft(value);
		setEditing(true);
	}, [value]);
	const cancel = useCallback(() => {
		cancelledRef.current = true;
		setEditing(false);
	}, []);
	const commit = useCallback(() => {
		if (cancelledRef.current) {
			cancelledRef.current = false;
			setEditing(false);
			return;
		}
		if (draft.trim() === "" && emptyPolicy === "keep") {
			setEditing(false);
			return;
		}
		onRename(draft);
		setEditing(false);
	}, [
		draft,
		emptyPolicy,
		onRename
	]);
	return {
		editing,
		draft,
		start,
		cancel,
		inputProps: {
			value: draft,
			maxLength,
			autoFocus: true,
			onChange: (e) => setDraft(e.target.value),
			onBlur: commit,
			onClick: (e) => e.stopPropagation(),
			onKeyDown: (e) => {
				e.stopPropagation();
				if (e.key === "Enter") {
					e.preventDefault();
					commit();
				} else if (e.key === "Escape") {
					e.preventDefault();
					cancel();
				}
			}
		}
	};
}
function AgentSidebarItem({ selected, onSelect, title, subtitle, meta, actions, disabled = false, editing = false, toggleable = false, ariaLabel, className }) {
	useSidebarItemStyle();
	const interactive = !disabled && !editing && (toggleable || !selected);
	const titleNode = typeof title === "string" ? /* @__PURE__ */ jsx("span", {
		className: FI_ITEM_TITLE_CLASS,
		children: title
	}) : title;
	return /* @__PURE__ */ jsxs("div", {
		className: joinClasses(FI_SIDEBAR_ITEM_CLASS, selected && "is-selected", editing && "is-editing", className),
		role: "button",
		tabIndex: 0,
		"aria-current": selected,
		"aria-label": ariaLabel,
		onClick: () => interactive && onSelect(),
		onKeyDown: (e) => {
			if (e.target !== e.currentTarget) return;
			if ((e.key === "Enter" || e.key === " ") && interactive) {
				e.preventDefault();
				onSelect();
			}
		},
		children: [/* @__PURE__ */ jsxs("div", {
			className: FI_ITEM_BODY_CLASS,
			children: [
				titleNode,
				subtitle != null && subtitle !== "" && /* @__PURE__ */ jsx("span", {
					className: "fi-sidebar-item-subtitle",
					children: subtitle
				}),
				meta != null && meta !== "" && /* @__PURE__ */ jsx("span", {
					className: "fi-sidebar-item-meta",
					children: meta
				})
			]
		}), actions]
	});
}
function EditableResourceItem({ title, selected, onSelect, onRename, subtitle, meta, actions, disabled = false, maxLength, emptyPolicy, renameLabel, renameInputLabel, renameGlyph = "✎", ariaLabel }) {
	const rename = useInlineRename(title, onRename, {
		maxLength,
		emptyPolicy
	});
	const titleNode = rename.editing ? /* @__PURE__ */ jsx("input", {
		className: FI_RESOURCE_RENAME_INPUT_CLASS,
		"aria-label": renameInputLabel,
		...rename.inputProps
	}) : title;
	return /* @__PURE__ */ jsx(AgentSidebarItem, {
		selected,
		onSelect,
		disabled,
		editing: rename.editing,
		ariaLabel,
		title: titleNode,
		subtitle,
		meta,
		actions: !rename.editing && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(ItemActionSlot, {
			label: renameLabel,
			disabled,
			onActivate: rename.start,
			children: renameGlyph
		}), actions] })
	});
}
export { AgentSidebarItem, DestructiveActionSlot, EditableResourceItem, ItemActionSlot, useInlineRename };

//# sourceMappingURL=AgentSidebarItem.js.map