<?php
declare(strict_types=1);

namespace FreeIntelligence\Membership;

use FreeIntelligence\Availability\Time;

/**
 * Mirror of @free-intelligence/core membership/term.ts; contracts/membership.vectors.json holds both to the same results.
 * A term is inclusive on both ends; `cancelled` keeps coverage until `end`, `refunded` removes it at once.
 *
 * @phpstan-type MembershipTerm array{start: string, end: string}
 * @phpstan-type MembershipRecord array{start: string, end: string, cancelled: bool, refunded: bool}
 */
final class Term {

	/** Same day of the month, clamped to the last day when the target month is shorter. */
	public static function addMonths( string $date, int $months ): string {
		if ( ! Time::isValidDate( $date ) ) {
			throw new \RangeException( "Invalid calendar date: {$date}" );
		}
		[ $year, $month, $day ] = array_map( 'intval', explode( '-', $date ) );
		$total                  = $year * 12 + $month - 1 + $months;
		$targetYear             = (int) floor( $total / 12 );
		$targetMonth            = $total - $targetYear * 12 + 1;
		$lastDay                = (int) ( new \DateTimeImmutable( sprintf( '%04d-%02d-01', $targetYear, $targetMonth ), new \DateTimeZone( 'UTC' ) ) )->format( 't' );
		return sprintf( '%04d-%02d-%02d', $targetYear, $targetMonth, min( $day, $lastDay ) );
	}

	/**
	 * Renewing before the current term ends chains the new one to the next day, so no paid day is lost.
	 *
	 * @return MembershipTerm
	 */
	public static function membershipTerm( int $months, string $today, ?string $currentEnd = null ): array {
		$start = null !== $currentEnd && '' !== $currentEnd && $currentEnd >= $today ? Time::addDays( $currentEnd, 1 ) : $today;
		return array( 'start' => $start, 'end' => Time::addDays( self::addMonths( $start, $months ), -1 ) );
	}

	/** Negative once $end has passed. */
	public static function daysRemaining( string $end, string $today ): int {
		return Time::daysBetween( $today, $end );
	}

	/**
	 * One of active, upcoming, cancelled, expired or refunded.
	 *
	 * @param MembershipRecord $membership
	 */
	public static function membershipStatus( array $membership, string $today ): string {
		if ( $membership['refunded'] ) {
			return 'refunded';
		}
		if ( $membership['end'] < $today ) {
			return 'expired';
		}
		if ( $membership['cancelled'] ) {
			return 'cancelled';
		}
		return $membership['start'] > $today ? 'upcoming' : 'active';
	}

	public static function isRenewalNoticeDue( string $end, string $today, int $noticeDays ): bool {
		$days = self::daysRemaining( $end, $today );
		return $days >= 0 && $days <= $noticeDays;
	}
}
