// src/shell/useLatestRef.ts
import { useEffect, useLayoutEffect, useRef } from "react";
var useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
function useLatestRef(value) {
  const ref = useRef(value);
  useIsomorphicLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

export {
  useLatestRef
};
//# sourceMappingURL=chunk-C2ZG6GEV.js.map