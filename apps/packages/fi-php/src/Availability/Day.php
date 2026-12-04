<?php
declare(strict_types=1);

namespace FreeIntelligence\Availability;

/**
 * Mirror of @free-intelligence/core availability/day.ts; contracts/availability-day.vectors.json holds both to the same results.
 *
 * @phpstan-import-type Interval from Intervals
 * @phpstan-import-type WeeklySlot from Validation
 * @phpstan-import-type DateOverride from Validation
 * @phpstan-import-type Rules from Validation
 * @phpstan-type Schedule array{weeklySchedule: list<WeeklySlot>, overrides: list<DateOverride>, ...}
 * @phpstan-type DayHours array{start: string, end: string}
 * @phpstan-type DateHours array{date: string, source: string, closed: bool, hours: list<DayHours>, overrides: list<DateOverride>, slots: list<WeeklySlot>}
 * @phpstan-type DayWindows array{windows: list<Interval>, nonWorking: list<Interval>, spilloverNext: list<Interval>, mergesApplied: bool, totalMinutes: int}
 * @phpstan-type DayResolution array{date: string, windows: list<Interval>, nonWorking: list<Interval>, spilloverNext: list<Interval>, mergesApplied: bool, totalMinutes: int, fullDayOff: bool}
 */
final class Day {

	/**
	 * The hours that govern one date, before any merging: an override replaces the weekly pattern.
	 *
	 * @param Schedule $schedule
	 * @return DateHours
	 */
	public static function hoursForDate( array $schedule, string $date ): array {
		$dated = array_values( array_filter( $schedule['overrides'], static fn( array $o ): bool => $o['date'] === $date ) );
		if ( array() !== $dated ) {
			$closed = false;
			foreach ( $dated as $o ) {
				$closed = $closed || $o['fullDayClosed'] || ! self::hasText( $o['start'] ?? null ) || ! self::hasText( $o['end'] ?? null );
			}
			$hours = $closed ? array() : array_map( static fn( array $o ): array => array( 'start' => $o['start'] ?? '', 'end' => $o['end'] ?? '' ), $dated );
			return array( 'date' => $date, 'source' => 'override', 'closed' => $closed, 'hours' => $hours, 'overrides' => $dated, 'slots' => array() );
		}
		$weekday = Time::dayOfWeek( $date );
		$slots   = array_values( array_filter( $schedule['weeklySchedule'], static fn( array $slot ): bool => $slot['day'] === $weekday ) );
		$hours   = array_map( static fn( array $slot ): array => array( 'start' => $slot['start'], 'end' => $slot['end'] ), $slots );
		return array( 'date' => $date, 'source' => 'weekly', 'closed' => array() === $slots, 'hours' => $hours, 'overrides' => array(), 'slots' => $slots );
	}

	/**
	 * A day's hours plus what the previous day spilled over midnight, as canonical windows; an end at or before the start runs into the next day.
	 *
	 * @param list<DayHours> $hours
	 * @param list<Interval> $spilloverFromPrev
	 * @return DayWindows
	 */
	public static function resolveDayWindows( array $hours, string $source = 'weekly', array $spilloverFromPrev = array() ): array {
		$windows       = array();
		$spilloverNext = array();
		foreach ( $hours as $entry ) {
			$start     = self::clockToMinutes( $entry['start'], 'start' );
			$clockEnd  = self::clockToMinutes( $entry['end'], 'end' );
			$end       = $clockEnd > $start ? $clockEnd : $clockEnd + Time::MINUTES_PER_DAY;
			$windows[] = array( 'start' => $start, 'end' => min( $end, Time::MINUTES_PER_DAY ), 'source' => $source );
			if ( $end > Time::MINUTES_PER_DAY ) {
				$spilloverNext[] = array( 'start' => 0, 'end' => $end - Time::MINUTES_PER_DAY );
			}
		}
		foreach ( $spilloverFromPrev as $spill ) {
			$clipped = array( 'start' => max( $spill['start'], 0 ), 'end' => min( $spill['end'], Time::MINUTES_PER_DAY ) );
			if ( $clipped['end'] > $clipped['start'] ) {
				$windows[] = $clipped + array( 'source' => 'spillover' );
			}
		}
		$merged = Intervals::mergeIntervals( $windows );
		return array(
			'windows'       => $merged,
			'nonWorking'    => Intervals::complementIntervals( $merged, array( 'start' => 0, 'end' => Time::MINUTES_PER_DAY ) ),
			'spilloverNext' => $spilloverNext,
			'mergesApplied' => count( $merged ) !== count( $windows ),
			'totalMinutes'  => array_sum( array_map( static fn( array $w ): int => $w['end'] - $w['start'], $merged ) ),
		);
	}

	/**
	 * A closing override wins over a shift that spilled in from the night before; a weekday without slots does not.
	 *
	 * @param Schedule       $schedule
	 * @param list<Interval> $spilloverFromPrev
	 * @return DayResolution
	 */
	public static function resolveDay( array $schedule, string $date, array $spilloverFromPrev = array() ): array {
		$hours = self::hoursForDate( $schedule, $date );
		if ( 'override' === $hours['source'] && $hours['closed'] ) {
			return array(
				'date'          => $date,
				'windows'       => array(),
				'nonWorking'    => array( array( 'start' => 0, 'end' => Time::MINUTES_PER_DAY ) ),
				'spilloverNext' => array(),
				'mergesApplied' => false,
				'totalMinutes'  => 0,
				'fullDayOff'    => true,
			);
		}
		$resolved = self::resolveDayWindows( $hours['hours'], $hours['source'], $spilloverFromPrev );
		return array( 'date' => $date ) + $resolved + array( 'fullDayOff' => array() === $resolved['windows'] );
	}

	/**
	 * Takes the daily break out of the windows; a break without both valid ends changes nothing.
	 *
	 * @param list<Interval> $windows
	 * @param Rules          $rules
	 * @return list<Interval>
	 */
	public static function applyBreak( array $windows, array $rules ): array {
		$start = $rules['breakStart'] ?? '';
		$end   = $rules['breakEnd'] ?? '';
		if ( '' === $start || '' === $end || ! Time::isValidTime( $start ) || ! Time::isValidTime( $end ) ) {
			return $windows;
		}
		if ( ! Time::isEndAfterStart( $start, $end ) ) {
			return $windows;
		}
		return Intervals::subtractInterval( $windows, array( 'start' => (int) Time::timeToMinutes( $start ), 'end' => (int) Time::timeToMinutes( $end ) ) );
	}

	/**
	 * Whether anything can be booked from $today on: some weekly hours, or a dated opening still ahead.
	 *
	 * @param Schedule $schedule
	 */
	public static function isSchedulable( array $schedule, string $today ): bool {
		foreach ( $schedule['weeklySchedule'] as $slot ) {
			if ( Time::timeToMinutes( $slot['end'] ) > Time::timeToMinutes( $slot['start'] ) ) {
				return true;
			}
		}
		foreach ( $schedule['overrides'] as $o ) {
			if ( $o['date'] >= $today && ! $o['fullDayClosed'] && self::hasText( $o['start'] ?? null ) && self::hasText( $o['end'] ?? null ) ) {
				return true;
			}
		}
		return false;
	}

	private static function clockToMinutes( string $time, string $role ): int {
		if ( 'end' === $role && 1 === preg_match( '/^24:00(?::00)?\z/', $time ) ) {
			return Time::MINUTES_PER_DAY;
		}
		if ( 1 !== preg_match( '/^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\z/', $time, $match ) ) {
			throw new \RangeException( "Invalid {$role} time: \"{$time}\" (expected HH:mm)" );
		}
		return (int) $match[1] * 60 + (int) $match[2];
	}

	private static function hasText( ?string $value ): bool {
		return null !== $value && '' !== $value;
	}
}
