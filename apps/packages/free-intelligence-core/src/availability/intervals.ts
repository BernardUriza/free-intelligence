/** Half-open `[start, end)` on any numeric axis: minutes of a day, minutes since an epoch, seconds. */
export interface Interval {
  start: number;
  end: number;
}

export function intervalsOverlap(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

/** Sorted by start; intervals that overlap or touch become one and keep the earlier one's other fields. */
export function mergeIntervals<T extends Interval>(intervals: readonly T[]): T[] {
  const merged: T[] = [];
  for (const interval of [...intervals].sort((a, b) => a.start - b.start)) {
    const last = merged[merged.length - 1];
    if (last && interval.start <= last.end) merged[merged.length - 1] = { ...last, end: Math.max(last.end, interval.end) };
    else merged.push(interval);
  }
  return merged;
}

export function subtractInterval<T extends Interval>(intervals: readonly T[], cut: Interval): T[] {
  return intervals.flatMap((interval) => {
    if (!intervalsOverlap(interval, cut)) return [interval];
    const before = cut.start > interval.start ? [{ ...interval, end: cut.start }] : [];
    const after = cut.end < interval.end ? [{ ...interval, start: cut.end }] : [];
    return [...before, ...after];
  });
}

/** What `bounds` has left once the intervals are taken out. */
export function complementIntervals(intervals: readonly Interval[], bounds: Interval): Interval[] {
  const gaps: Interval[] = [];
  let cursor = bounds.start;
  for (const { start, end } of mergeIntervals(intervals)) {
    if (start > cursor) gaps.push({ start: cursor, end: Math.min(start, bounds.end) });
    cursor = Math.max(cursor, end);
  }
  if (cursor < bounds.end) gaps.push({ start: cursor, end: bounds.end });
  return gaps.filter((gap) => gap.end > gap.start);
}

/** The first existing interval the candidate overlaps, or `null` when it is free. */
export function findConflict<T extends Interval>(existing: readonly T[], candidate: Interval): T | null {
  if (!(candidate.end > candidate.start)) throw new RangeError('An interval must end after it starts');
  return existing.find((interval) => intervalsOverlap(interval, candidate)) ?? null;
}
