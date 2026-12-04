<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Availability;

use FreeIntelligence\Availability\Day;
use FreeIntelligence\Availability\Intervals;
use FreeIntelligence\Availability\Slots;
use FreeIntelligence\Availability\Time;
use FreeIntelligence\Availability\Validation;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** Core's vectors are the truth: a red case means the port is wrong, never the vector. */
final class AvailabilityVectorsTest extends TestCase {

	private const CONTRACTS = __DIR__ . '/../../../free-intelligence-core/contracts/';

	private const CLASSES = array( Time::class, Intervals::class, Validation::class, Day::class, Slots::class );

	/** @return array<string, mixed> */
	private static function read( string $file ): array {
		$decoded = json_decode( (string) file_get_contents( self::CONTRACTS . $file ), true, 512, JSON_THROW_ON_ERROR );
		self::assertIsArray( $decoded );
		return $decoded;
	}

	/** @return iterable<string, array{array<string, mixed>, array<string, mixed>}> */
	public static function availabilityCases(): iterable {
		foreach ( self::read( 'availability.vectors.json' )['cases'] as $case ) {
			yield $case['name'] => array( $case['availability'], $case['expected'] );
		}
	}

	/**
	 * @param array<string, mixed> $availability
	 * @param array<string, mixed> $expected
	 */
	#[DataProvider( 'availabilityCases' )]
	public function test_validates_and_finds_gaps_as_core( array $availability, array $expected ): void {
		$this->assertSame( self::canonical( $expected['errors'] ), self::canonical( Validation::validateAvailability( $availability ) ) );
		$this->assertSame( self::canonical( $expected['gaps'] ), self::canonical( Validation::findGaps( $availability['weeklySchedule'] ) ) );
	}

	/** @return iterable<string, array{string, list<mixed>, array<string, mixed>}> */
	public static function dayCases(): iterable {
		foreach ( self::read( 'availability-day.vectors.json' )['cases'] as $case ) {
			yield $case['name'] => array( $case['operation'], $case['args'], $case['expected'] );
		}
	}

	/**
	 * @param list<mixed>          $args
	 * @param array<string, mixed> $expected
	 */
	#[DataProvider( 'dayCases' )]
	public function test_resolves_days_and_slots_as_core( string $operation, array $args, array $expected ): void {
		$owner = self::owner( $operation );
		if ( isset( $expected['error'] ) ) {
			$this->assertSame( 'RangeError', $expected['error']['name'] );
			$this->expectException( \RangeException::class );
			$this->expectExceptionMessage( $expected['error']['message'] );
		}
		$this->assertSame( self::canonical( $expected['result'] ?? null ), self::canonical( $owner::$operation( ...$args ) ) );
	}

	public function test_hasBlockingErrors_reads_only_errors(): void {
		$this->assertFalse( Validation::hasBlockingErrors( array( array( 'type' => 'invalid_time', 'message' => 'x', 'severity' => 'warning' ) ) ) );
		$this->assertTrue( Validation::hasBlockingErrors( array( array( 'type' => 'overlap', 'message' => 'x', 'severity' => 'error' ) ) ) );
	}

	public function test_time_helpers_follow_javascript(): void {
		$this->assertSame( 540.0, Time::timeToMinutes( '09:00' ) );
		$this->assertNan( Time::timeToMinutes( 'nine' ) );
		$this->assertSame( '01:05', Time::minutesToTime( 1505 ) );
		$this->assertTrue( Time::isValidTime( '23:59' ) );
		$this->assertFalse( Time::isValidTime( '24:00' ) );
		$this->assertFalse( Time::isValidDate( '2025-02-29' ) );
		$this->assertTrue( Time::isEndAfterStart( '09:00', '09:01' ) );
	}

	/** @return class-string */
	private static function owner( string $operation ): string {
		foreach ( self::CLASSES as $class ) {
			if ( method_exists( $class, $operation ) && ( new \ReflectionMethod( $class, $operation ) )->isPublic() ) {
				return $class;
			}
		}
		self::fail( "fi-php has no public {$operation}" );
	}

	/** Same values and types; the key order of an object does not count, the order of a list does. */
	private static function canonical( mixed $value ): mixed {
		if ( ! is_array( $value ) ) {
			return $value;
		}
		$value = array_map( array( self::class, 'canonical' ), $value );
		if ( ! array_is_list( $value ) ) {
			ksort( $value );
		}
		return $value;
	}
}
