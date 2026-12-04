<?php
declare(strict_types=1);

namespace FreeIntelligence\Availability;

/**
 * Mirror of @free-intelligence/core availability/slots.ts. Appointments, busy time and notBefore are local
 * minutes: wall-clock minutes since 1970-01-01 00:00 in the schedule's own zone; the caller converts instants.
 *
 * @phpstan-import-type Interval from Intervals
 * @phpstan-import-type Rules from Validation
 * @phpstan-import-type Availability from Validation
 * @phpstan-type SlotQuery array{from: string, to: string, appointments?: list<Interval>, busy?: list<Interval>, notBefore?: int|null}
 * @phpstan-type BookableSlot array{date: string, start: int, end: int}
 */
final class Slots {

	private const EPOCH = '1970-01-01';

	private const SHORTEST_SLOT = 5;

	public static function toLocalMinutes( string $date, int $minuteOfDay = 0 ): int {
		return Time::daysBetween( self::EPOCH, $date ) * Time::MINUTES_PER_DAY + $minuteOfDay;
	}

	/** @return array{date: string, minute: int} */
	public static function fromLocalMinutes( int $localMinutes ): array {
		$days = (int) floor( $localMinutes / Time::MINUTES_PER_DAY );
		return array( 'date' => Time::addDays( self::EPOCH, $days ), 'minute' => $localMinutes - $days * Time::MINUTES_PER_DAY );
	}

	/** @param Rules $rules */
	public static function slotDuration( array $rules ): int {
		return max( self::SHORTEST_SLOT, $rules['minSlotDuration'] ?? Defaults::RULES['minSlotDuration'] );
	}

	/** @param Rules $rules */
	public static function slotBuffer( array $rules ): int {
		return max( 0, $rules['bufferBetweenAppointments'] ?? 0 );
	}

	/**
	 * Null when the rules set no hourly limit.
	 *
	 * @param Rules $rules
	 */
	public static function hourlyCapacity( array $rules ): ?int {
		$capacity = $rules['maxPatientsPerHour'] ?? null;
		return null === $capacity ? null : max( 1, $capacity );
	}

	/**
	 * Every slot the schedule offers from $query['from'] to $query['to'], both inclusive; the buffer guards appointments, never busy time.
	 *
	 * @param Availability $availability
	 * @param SlotQuery    $query
	 * @return list<BookableSlot>
	 */
	public static function generateSlots( array $availability, array $query ): array {
		$rules        = $availability['rules'];
		$appointments = $query['appointments'] ?? array();
		$notBefore    = $query['notBefore'] ?? null;
		$duration     = self::slotDuration( $rules );
		$buffer       = self::slotBuffer( $rules );
		$capacity     = self::hourlyCapacity( $rules );

		$bookedPerHour = array();
		foreach ( $appointments as $appointment ) {
			$hour                   = self::hourOf( $appointment['start'] );
			$bookedPerHour[ $hour ] = ( $bookedPerHour[ $hour ] ?? 0 ) + 1;
		}
		$guarded = array_map( static fn( array $a ): array => array( 'start' => $a['start'] - $buffer, 'end' => $a['end'] + $buffer ), $appointments );
		$taken   = array_merge( $guarded, $query['busy'] ?? array() );

		$slots     = array();
		$spillover = Day::resolveDay( $availability, Time::addDays( $query['from'], -1 ) )['spilloverNext'];
		for ( $date = $query['from']; $date <= $query['to']; $date = Time::addDays( $date, 1 ) ) {
			$day      = Day::resolveDay( $availability, $date, $spillover );
			$midnight = self::toLocalMinutes( $date );
			foreach ( Day::applyBreak( $day['windows'], $rules ) as $window ) {
				for ( $start = $window['start']; $start + $duration <= $window['end']; $start += $duration + $buffer ) {
					$local = array( 'start' => $midnight + $start, 'end' => $midnight + $start + $duration );
					if ( null !== $notBefore && $local['start'] < $notBefore ) {
						continue;
					}
					foreach ( $taken as $interval ) {
						if ( Intervals::intervalsOverlap( $local, $interval ) ) {
							continue 2;
						}
					}
					if ( null !== $capacity && ( $bookedPerHour[ self::hourOf( $local['start'] ) ] ?? 0 ) >= $capacity ) {
						continue;
					}
					$slots[] = array( 'date' => $date, 'start' => $start, 'end' => $start + $duration );
				}
			}
			$spillover = $day['spilloverNext'];
		}
		return $slots;
	}

	private static function hourOf( int $localMinutes ): int {
		return (int) floor( $localMinutes / 60 );
	}
}
