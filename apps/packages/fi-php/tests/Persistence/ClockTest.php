<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence;

use FreeIntelligence\Persistence\FixedClock;
use FreeIntelligence\Persistence\SystemClock;
use PHPUnit\Framework\TestCase;

final class ClockTest extends TestCase {

	public function test_the_system_clock_reads_the_real_time_in_utc_by_default(): void {
		$before = time();
		$now    = ( new SystemClock() )->now();
		$this->assertSame( 'UTC', $now->getTimezone()->getName() );
		$this->assertGreaterThanOrEqual( $before, $now->getTimestamp() );
		$this->assertLessThanOrEqual( time(), $now->getTimestamp() );
	}

	public function test_the_system_clock_takes_a_zone(): void {
		$this->assertSame( 'America/Mexico_City', ( new SystemClock( new \DateTimeZone( 'America/Mexico_City' ) ) )->now()->getTimezone()->getName() );
	}

	public function test_a_fixed_clock_stands_still_until_advanced(): void {
		$clock = FixedClock::at( '2026-12-01 10:00:00' );
		$this->assertSame( '2026-12-01 10:00:00', $clock->now()->format( 'Y-m-d H:i:s' ) );
		$this->assertSame( $clock->now(), $clock->now() );
		$clock->advance( 90 );
		$this->assertSame( '2026-12-01 10:01:30', $clock->now()->format( 'Y-m-d H:i:s' ) );
		$clock->advance( -30 );
		$this->assertSame( '2026-12-01 10:01:00', $clock->now()->format( 'Y-m-d H:i:s' ) );
	}

	public function test_a_zone_changes_how_the_instant_reads_and_not_the_instant(): void {
		$utc   = ( new SystemClock() )->now();
		$local = ( new SystemClock( new \DateTimeZone( 'America/Mexico_City' ) ) )->now();
		$this->assertLessThanOrEqual( 1, abs( $local->getTimestamp() - $utc->getTimestamp() ) );
		$this->assertSame( -6 * 3600, $local->getOffset() );
	}

	public function test_a_fixed_clock_takes_a_zone_and_a_time_that_is_not_one_is_refused(): void {
		$clock = FixedClock::at( '2026-12-01 10:00:00', new \DateTimeZone( 'America/Mexico_City' ) );
		$this->assertSame( '2026-12-01T10:00:00-06:00', $clock->now()->format( DATE_ATOM ) );
		$this->assertSame( 'UTC', FixedClock::at( '2026-12-01 10:00:00' )->now()->getTimezone()->getName() );
		$this->expectException( \InvalidArgumentException::class );
		FixedClock::at( 'not a time' );
	}
}
