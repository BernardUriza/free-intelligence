"use client";
import { jsx } from "react/jsx-runtime";
// src/messages/MessageImages.tsx
function MessageImages({ images, className, imageClassName, altLabel = "Imagen adjunta" }) {
	if (!images || images.length === 0) return null;
	return /* @__PURE__ */ jsx("div", {
		className,
		"data-fi-message-images": "",
		style: {
			display: "flex",
			flexWrap: "wrap",
			gap: "0.5rem",
			marginBottom: "0.5rem"
		},
		children: images.map((img, i) => /* @__PURE__ */ jsx("img", {
			src: `data:${img.mediaType};base64,${img.data}`,
			alt: `${altLabel} ${i + 1}`,
			loading: "lazy",
			style: {
				maxWidth: "min(100%, 20rem)",
				maxHeight: "20rem",
				borderRadius: "0.75rem",
				display: "block",
				objectFit: "contain"
			},
			className: imageClassName
		}, i))
	});
}
export { MessageImages };

//# sourceMappingURL=MessageImages.js.map