"use client";
import "../../../theme/breakpoints.js";
import { useMediaQuery } from "../../../shell/useMediaQuery.js";
// src/agent/conversation-surface/hooks/useSurfaceLayout.ts
function useSurfaceLayout(layout) {
	const contentInset = useMediaQuery("(max-width: 768px)") ? "100%" : "calc(100% - 60px)";
	return {
		rootStyle: layout === "contained" ? {
			display: "flex",
			flexDirection: "column",
			height: "100%",
			minHeight: 0,
			overflow: "hidden"
		} : {
			display: "flex",
			flexDirection: "column",
			height: "100dvh"
		},
		contentInset
	};
}
export { useSurfaceLayout };

//# sourceMappingURL=useSurfaceLayout.js.map