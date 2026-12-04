<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Membership;

use FreeIntelligence\Membership\Term;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class TermVectorsTest extends TestCase {

	private const VECTORS = __DIR__ . '/../../../free-intelligence-core/contracts/membership.vectors.json';

	/** @return iterable<string, array{array<string, mixed>}> */
	public static function cases(): iterable {
		$vectors = json_decode( (string) file_get_contents( self::VECTORS ), true, 512, JSON_THROW_ON_ERROR );
		self::assertIsArray( $vectors );
		foreach ( $vectors['cases'] as $case ) {
			yield $case['name'] => array( $case );
		}
	}

	/** @param array<string, mixed> $c */
	#[DataProvider( 'cases' )]
	public function test_computes_the_same_as_core( array $c ): void {
		$obtained = match ( $c['operation'] ) {
			'addMonths'          => Term::addMonths( $c['date'], $c['months'] ),
			'membershipTerm'     => Term::membershipTerm( $c['months'], $c['today'], $c['currentEnd'] ),
			'daysRemaining'      => Term::daysRemaining( $c['end'], $c['today'] ),
			'membershipStatus'   => Term::membershipStatus(
				array( 'start' => $c['start'], 'end' => $c['end'], 'cancelled' => $c['cancelled'], 'refunded' => $c['refunded'] ),
				$c['today']
			),
			'isRenewalNoticeDue' => Term::isRenewalNoticeDue( $c['end'], $c['today'], $c['noticeDays'] ),
		};
		$this->assertSame( $c['expected'], $obtained );
	}

	public function test_an_impossible_date_is_a_range_error_as_in_core(): void {
		$this->expectException( \RangeException::class );
		$this->expectExceptionMessage( 'Invalid calendar date: 2026-02-30' );
		Term::addMonths( '2026-02-30', 1 );
	}
}
