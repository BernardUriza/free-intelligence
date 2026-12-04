import { useEffect, useLayoutEffect, useRef, type MutableRefObject } from 'react';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// Latest value for handlers and effects, updated after commit instead of during render.
export function useLatestRef<T>(value: T): MutableRefObject<T> {
  const ref = useRef(value);
  useIsomorphicLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}
