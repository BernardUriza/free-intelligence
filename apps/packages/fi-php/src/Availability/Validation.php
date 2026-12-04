<?php
declare(strict_types=1);

namespace FreeIntelligence\Availability;

/**
 * Mirror of @free-intelligence/core availability/validation.ts; contracts/availability.vectors.json holds both to the same results.
 *
 * @phpstan-type WeeklySlot array{day: int, start: string, end: string, label?: string}
 * @phpstan-type DateOverride array{date: string, start?: string, end?: string, fullDayClosed: bool, reason?: string}
 * @phpstan-type Rules array{breakStart?: string, breakEnd?: string, minSlotDuration?: int, maxPatientsPerHour?: int, bufferBetweenAppointments?: int}
 * @phpstan-type Availability array{version: int, weeklySchedule: list<WeeklySlot>, overrides: list<DateOverride>, rules: Rules}
 * @phpstan-type AvailabilityError array{type: string, day?: int, date?: string, slotIndex?: int, message: string, severity: string}
 * @phpstan-type Problem array{type: string, message: string}
 * @phpstan-type ScheduleGap array{day: int, from: string, to: string}
 */
final class Validation {

	private const MIN_SLOT_DURATION = 5;

	/**
	 * @param WeeklySlot $a
	 * @param WeeklySlot $b
	 */
	public static function slotsOverlap( array $a, array $b ): bool {
		return $a['day'] === $b['day']
			&& Time::timeToMinutes( $a['start'] ) < Time::timeToMinutes( $b['end'] )
			&& Time::timeToMinutes( $b['start'] ) < Time::timeToMinutes( $a['end'] );
	}

	/**
	 * @param Availability $availability
	 * @return list<AvailabilityError>
	 */
	public static function validateAvailability( array $availability ): array {
		$errors = array();
		foreach ( self::slotsByDay( $availability['weeklySchedule'] ) as $day => $slots ) {
			array_push( $errors, ...self::problemsInDay( $day, $slots ) );
		}
		return array_merge( $errors, self::problemsInOverrides( $availability['overrides'] ), self::problemsInRules( $availability['rules'] ) );
	}

	/** @param list<AvailabilityError> $errors */
	public static function hasBlockingErrors( array $errors ): bool {
		foreach ( $errors as $error ) {
			if ( 'error' === $error['severity'] ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * @param list<WeeklySlot> $slots
	 * @return list<ScheduleGap>
	 */
	public static function findGaps( array $slots ): array {
		$gaps = array();
		foreach ( self::slotsByDay( $slots ) as $day => $ofDay ) {
			usort( $ofDay, static fn( array $a, array $b ): int => Time::timeToMinutes( $a['start'] ) <=> Time::timeToMinutes( $b['start'] ) );
			for ( $i = 1, $total = count( $ofDay ); $i < $total; $i++ ) {
				if ( Time::isEndAfterStart( $ofDay[ $i - 1 ]['end'], $ofDay[ $i ]['start'] ) ) {
					$gaps[] = array( 'day' => $day, 'from' => $ofDay[ $i - 1 ]['end'], 'to' => $ofDay[ $i ]['start'] );
				}
			}
		}
		return $gaps;
	}

	/** @return Problem|null */
	private static function problemInHours( string $start, string $end ): ?array {
		if ( ! Time::isValidTime( $start ) ) {
			return array( 'type' => 'invalid_time', 'message' => "Hora de inicio inválida: {$start}" );
		}
		if ( ! Time::isValidTime( $end ) ) {
			return array( 'type' => 'invalid_time', 'message' => "Hora de fin inválida: {$end}" );
		}
		if ( ! Time::isEndAfterStart( $start, $end ) ) {
			return array( 'type' => 'end_before_start', 'message' => "La hora de fin ({$end}) debe ser posterior a la de inicio ({$start})" );
		}
		return null;
	}

	/**
	 * @param DateOverride $override
	 * @return Problem|null
	 */
	private static function problemInOverride( array $override ): ?array {
		if ( ! Time::isValidDate( $override['date'] ) ) {
			return array( 'type' => 'invalid_time', 'message' => "Fecha inválida: {$override['date']}" );
		}
		if ( $override['fullDayClosed'] ) {
			return null;
		}
		$start = $override['start'] ?? '';
		$end   = $override['end'] ?? '';
		if ( '' === $start || '' === $end ) {
			return array( 'type' => 'invalid_time', 'message' => 'Debe especificar hora de inicio y fin, o marcar como día libre' );
		}
		return self::problemInHours( $start, $end );
	}

	/**
	 * @param list<WeeklySlot> $slots
	 * @return array<int, non-empty-list<WeeklySlot>>
	 */
	private static function slotsByDay( array $slots ): array {
		$byDay = array();
		foreach ( $slots as $slot ) {
			$byDay[ $slot['day'] ][] = $slot;
		}
		return $byDay;
	}

	/**
	 * @param list<WeeklySlot> $slots
	 * @return list<AvailabilityError>
	 */
	private static function problemsInDay( int $day, array $slots ): array {
		$errors = array();
		foreach ( $slots as $index => $slot ) {
			$problem = self::problemInHours( $slot['start'], $slot['end'] );
			if ( null !== $problem ) {
				$errors[] = $problem + array( 'day' => $day, 'slotIndex' => $index, 'severity' => 'error' );
			}
			foreach ( array_slice( $slots, 0, $index ) as $previous ) {
				if ( self::slotsOverlap( $previous, $slot ) ) {
					$errors[] = array(
						'type'      => 'overlap',
						'day'       => $day,
						'slotIndex' => $index,
						'message'   => "Solapamiento detectado: {$previous['start']}-{$previous['end']} y {$slot['start']}-{$slot['end']}",
						'severity'  => 'error',
					);
				}
			}
		}
		return $errors;
	}

	/**
	 * @param list<DateOverride> $overrides
	 * @return list<AvailabilityError>
	 */
	private static function problemsInOverrides( array $overrides ): array {
		$errors = array();
		$seen   = array();
		foreach ( $overrides as $override ) {
			$date    = $override['date'];
			$problem = self::problemInOverride( $override );
			if ( null !== $problem ) {
				$errors[] = $problem + array( 'date' => $date, 'severity' => 'error' );
			}
			if ( isset( $seen[ $date ] ) ) {
				$errors[] = array( 'type' => 'duplicate_date', 'date' => $date, 'message' => "Fecha duplicada: {$date}", 'severity' => 'error' );
			}
			$seen[ $date ] = true;
		}
		return $errors;
	}

	/**
	 * @param Rules $rules
	 * @return list<AvailabilityError>
	 */
	private static function problemsInRules( array $rules ): array {
		$errors = array();
		$start  = $rules['breakStart'] ?? '';
		$end    = $rules['breakEnd'] ?? '';
		if ( '' !== $start && '' !== $end ) {
			$problem = self::problemInHours( $start, $end );
			if ( null !== $problem ) {
				$errors[] = array( 'type' => $problem['type'], 'message' => "Descanso: {$problem['message']}", 'severity' => 'error' );
			}
		} elseif ( '' !== $start || '' !== $end ) {
			$errors[] = array( 'type' => 'invalid_time', 'message' => 'Debe especificar tanto inicio como fin del descanso', 'severity' => 'warning' );
		}
		if ( isset( $rules['minSlotDuration'] ) && $rules['minSlotDuration'] < self::MIN_SLOT_DURATION ) {
			$errors[] = array( 'type' => 'invalid_time', 'message' => 'La duración mínima debe ser al menos ' . self::MIN_SLOT_DURATION . ' minutos', 'severity' => 'error' );
		}
		if ( isset( $rules['maxPatientsPerHour'] ) && $rules['maxPatientsPerHour'] < 1 ) {
			$errors[] = array( 'type' => 'invalid_time', 'message' => 'Debe permitir al menos 1 paciente por hora', 'severity' => 'error' );
		}
		return $errors;
	}
}
