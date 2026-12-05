import { useEffect, useLayoutEffect, useRef } from "react";
// src/shell/useLatestRef.ts
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
function useLatestRef(value) {
	const ref = useRef(value);
	useIsomorphicLayoutEffect(() => {
		ref.current = value;
	});
	return ref;
}
export { useLatestRef };

//# sourceMappingURL=useLatestRef.js.map