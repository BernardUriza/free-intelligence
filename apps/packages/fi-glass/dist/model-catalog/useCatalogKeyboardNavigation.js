"use client";
import { useEffect, useRef, useState } from "react";
// src/model-catalog/useCatalogKeyboardNavigation.ts
function isEditable(target) {
	return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}
/**
* `/` focuses search; arrows and Enter drive the list only while the search box or the sheet itself
* has focus, so a focused button, select or another dialog keeps its own keys.
*/
function useCatalogKeyboardNavigation({ open, models, installing, onInstall }) {
	const [selectedId, setSelectedId] = useState(null);
	const selectedIndex = selectedId === null ? -1 : models.findIndex((model) => model.id === selectedId);
	const listRef = useRef(null);
	const searchRef = useRef(null);
	useEffect(() => {
		if (!open) return;
		const ownsKey = (target) => target === searchRef.current || target === document.body || target === listRef.current?.closest("[role=\"dialog\"]");
		const onKey = (e) => {
			if (e.key === "/") {
				if (isEditable(e.target)) return;
				e.preventDefault();
				searchRef.current?.focus();
				return;
			}
			if (!ownsKey(e.target)) return;
			const total = models.length;
			if (total === 0) return;
			const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
			const target = step === 0 ? void 0 : models[(selectedIndex + step + total) % total];
			if (target) {
				e.preventDefault();
				setSelectedId(target.id);
			} else if (e.key === "Enter" && selectedIndex >= 0) {
				const model = models[selectedIndex];
				if (model && !model.is_installed && !(model.id in installing)) {
					e.preventDefault();
					onInstall(model);
				}
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [
		open,
		models,
		selectedIndex,
		installing,
		onInstall
	]);
	useEffect(() => {
		if (selectedIndex < 0 || !listRef.current) return;
		listRef.current.querySelectorAll("[data-catalog-row]")[selectedIndex]?.scrollIntoView?.({
			block: "nearest",
			behavior: "smooth"
		});
	}, [selectedIndex]);
	return {
		selectedIndex,
		listRef,
		searchRef
	};
}
export { useCatalogKeyboardNavigation };

//# sourceMappingURL=useCatalogKeyboardNavigation.js.map