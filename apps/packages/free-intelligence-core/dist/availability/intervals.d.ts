/** Half-open `[start, end)` on any numeric axis: minutes of a day, minutes since an epoch, seconds. */
export interface Interval {
  start: number;
  end: number;
}
export declare function intervalsOverlap(a: Interval, b: Interval): boolean;
/** Sorted by start; intervals that overlap or touch become one and keep the earlier one's other fields. */
export declare function mergeIntervals<T extends Interval>(intervals: readonly T[]): T[];
export declare function subtractInterval<T extends Interval>(intervals: readonly T[], cut: Interval): T[];
/** What `bounds` has left once the intervals are taken out. */
export declare function complementIntervals(intervals: readonly Interval[], bounds: Interval): Interval[];
/** The first existing interval the candidate overlaps, or `null` when it is free. */
export declare function findConflict<T extends Interval>(existing: readonly T[], candidate: Interval): T | null;