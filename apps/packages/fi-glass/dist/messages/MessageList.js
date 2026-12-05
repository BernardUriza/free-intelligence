"use client";
import { jsx, jsxs } from "react/jsx-runtime";
// src/messages/MessageList.tsx
function MessageList({ groups, renderItem, renderDivider, containerClassName, groupClassName, header, footer }) {
	return /* @__PURE__ */ jsxs("div", {
		className: containerClassName,
		children: [
			header,
			groups.map((group) => /* @__PURE__ */ jsxs("div", { children: [renderDivider?.(group.key), /* @__PURE__ */ jsx("div", {
				className: groupClassName,
				children: group.items.map((item, idx) => renderItem(item, idx))
			})] }, group.key)),
			footer
		]
	});
}
export { MessageList };

//# sourceMappingURL=MessageList.js.map