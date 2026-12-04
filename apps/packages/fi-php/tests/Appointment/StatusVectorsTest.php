<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Appointment;

use FreeIntelligence\Appointment\Status;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class StatusVectorsTest extends TestCase {

	private const VECTORS = __DIR__ . '/../../../free-intelligence-core/contracts/appointment.vectors.json';

	/** @return iterable<string, array{array<string, mixed>}> */
	private static function section( string $name ): iterable {
		$vectors = json_decode( (string) file_get_contents( self::VECTORS ), true, 512, JSON_THROW_ON_ERROR );
		self::assertIsArray( $vectors );
		foreach ( $vectors[ $name ] as $case ) {
			yield $case['name'] => array( $case );
		}
	}

	/** @return iterable<string, array{array<string, mixed>}> */
	public static function transitionCases(): iterable {
		return self::section( 'transitions' );
	}

	/** @return iterable<string, array{array<string, mixed>}> */
	public static function deskCases(): iterable {
		return self::section( 'desk' );
	}

	/** @param array<string, mixed> $c */
	#[DataProvider( 'transitionCases' )]
	public function test_transitions_as_core( array $c ): void {
		$this->assertSame( $c['expected'], Status::from( $c['from'] )->canTransition( Status::from( $c['to'] ) ) );
	}

	/** @param array<string, mixed> $c */
	#[DataProvider( 'deskCases' )]
	public function test_desk_transitions_as_core( array $c ): void {
		$offered = Status::deskTransitions( Status::from( $c['status'] ), new \DateTimeImmutable( $c['start'] ), new \DateTimeImmutable( $c['now'] ) );
		$this->assertSame( $c['expected'], array_map( static fn( Status $s ): string => $s->value, $offered ) );
	}

	public function test_the_instant_counts_not_the_zone(): void {
		$start = new \DateTimeImmutable( '2026-12-15T10:00:00-06:00' );
		$this->assertContains( Status::NoShow, Status::deskTransitions( Status::Confirmed, $start, new \DateTimeImmutable( '2026-12-15T16:00:00Z' ) ) );
		$this->assertNotContains( Status::NoShow, Status::deskTransitions( Status::Confirmed, $start, new \DateTimeImmutable( '2026-12-15T15:59:59Z' ) ) );
	}
}
