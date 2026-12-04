<?php
declare(strict_types=1);

namespace FreeIntelligence\Availability;

/**
 * Mirror of @free-intelligence/core availability/intervals.ts. An interval is half-open [start, end)
 * and may carry fields of its own, which every operation keeps.
 *
 * @phpstan-type Interval array{start: int, end: int, ...}
 */
final class Intervals {

	/**
	 * @param Interval $a
	 * @param Interval $b
	 */
	public static function intervalsOverlap( array $a, array $b ): bool {
		return $a['start'] < $b['end'] && $b['start'] < $a['end'];
	}

	/**
	 * Sorted by start; intervals that overlap or touch become one and keep the earlier one's other fields.
	 *
	 * @param list<Interval> $intervals
	 * @return list<Interval>
	 */
	public static function mergeIntervals( array $intervals ): array {
		usort( $intervals, static fn( array $a, array $b ): int => $a['start'] <=> $b['start'] );
		$merged = array();
		foreach ( $intervals as $interval ) {
			$last = count( $merged ) - 1;
			if ( $last >= 0 && $interval['start'] <= $merged[ $last ]['end'] ) {
				$merged[ $last ]['end'] = max( $merged[ $last ]['end'], $interval['end'] );
			} else {
				$merged[] = $interval;
			}
		}
		return $merged;
	}

	/**
	 * @param list<Interval>  $intervals
	 * @param Interval $cut
	 * @return list<Interval>
	 */
	public static function subtractInterval( array $intervals, array $cut ): array {
		$result = array();
		foreach ( $intervals as $interval ) {
			if ( ! self::intervalsOverlap( $interval, $cut ) ) {
				$result[] = $interval;
				continue;
			}
			if ( $cut['start'] > $interval['start'] ) {
				$before        = $interval;
				$before['end'] = $cut['start'];
				$result[]      = $before;
			}
			if ( $cut['end'] < $interval['end'] ) {
				$after          = $interval;
				$after['start'] = $cut['end'];
				$result[]       = $after;
			}
		}
		return $result;
	}

	/**
	 * What $bounds has left once the intervals are taken out.
	 *
	 * @param list<Interval> $intervals
	 * @param Interval       $bounds
	 * @return list<Interval>
	 */
	public static function complementIntervals( array $intervals, array $bounds ): array {
		$gaps   = array();
		$cursor = $bounds['start'];
		foreach ( self::mergeIntervals( $intervals ) as $interval ) {
			if ( $interval['start'] > $cursor ) {
				$gaps[] = array( 'start' => $cursor, 'end' => min( $interval['start'], $bounds['end'] ) );
			}
			$cursor = max( $cursor, $interval['end'] );
		}
		if ( $cursor < $bounds['end'] ) {
			$gaps[] = array( 'start' => $cursor, 'end' => $bounds['end'] );
		}
		return array_values( array_filter( $gaps, static fn( array $gap ): bool => $gap['end'] > $gap['start'] ) );
	}

	/**
	 * The first existing interval the candidate overlaps, or null when it is free.
	 *
	 * @param list<Interval>  $existing
	 * @param Interval $candidate
	 * @return Interval|null
	 */
	public static function findConflict( array $existing, array $candidate ): ?array {
		if ( ! ( $candidate['end'] > $candidate['start'] ) ) {
			throw new \RangeException( 'An interval must end after it starts' );
		}
		foreach ( $existing as $interval ) {
			if ( self::intervalsOverlap( $interval, $candidate ) ) {
				return $interval;
			}
		}
		return null;
	}
}
