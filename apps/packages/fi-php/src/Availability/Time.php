<?php
declare(strict_types=1);

namespace FreeIntelligence\Availability;

/** Mirror of @free-intelligence/core availability/time.ts; contracts/availability-day.vectors.json holds both to the same results. */
final class Time {

	public const MINUTES_PER_DAY = 1440;

	/** Same as time.split(':').map(Number) in JS: anything that is not a number gives NaN, and NaN never compares true. */
	public static function timeToMinutes( string $time ): float {
		$parts = explode( ':', $time );
		$hours = self::jsNumber( $parts[0] );
		$min   = array_key_exists( 1, $parts ) ? self::jsNumber( $parts[1] ) : NAN;
		return $hours * 60 + $min;
	}

	public static function minutesToTime( int $minutes ): string {
		$hours = intdiv( $minutes, 60 ) % 24;
		return sprintf( '%02d:%02d', $hours, $minutes % 60 );
	}

	public static function isValidTime( string $time ): bool {
		return 1 === preg_match( '/^([0-1][0-9]|2[0-3]):[0-5][0-9]\z/', $time );
	}

	public static function isEndAfterStart( string $start, string $end ): bool {
		return self::timeToMinutes( $end ) > self::timeToMinutes( $start );
	}

	public static function isValidDate( string $date ): bool {
		return 1 === preg_match( '/^(\d{4})-(\d{2})-(\d{2})\z/', $date, $m ) && checkdate( (int) $m[2], (int) $m[3], (int) $m[1] );
	}

	public static function addDays( string $date, int $days ): string {
		return self::toUtc( $date )->modify( sprintf( '%+d days', $days ) )->format( 'Y-m-d' );
	}

	/** Whole days from $from to $to; negative when $to is earlier. */
	public static function daysBetween( string $from, string $to ): int {
		return intdiv( self::toUtc( $to )->getTimestamp() - self::toUtc( $from )->getTimestamp(), 86400 );
	}

	/** As JavaScript counts it: 0 is Sunday. */
	public static function dayOfWeek( string $date ): int {
		return (int) self::toUtc( $date )->format( 'w' );
	}

	private static function toUtc( string $date ): \DateTimeImmutable {
		if ( ! self::isValidDate( $date ) ) {
			throw new \RangeException( "Invalid calendar date: {$date}" );
		}
		return new \DateTimeImmutable( $date, new \DateTimeZone( 'UTC' ) );
	}

	private static function jsNumber( string $value ): float {
		$text = trim( $value );
		if ( '' === $text ) {
			return 0.0;
		}
		return is_numeric( $text ) ? (float) $text : NAN;
	}
}
