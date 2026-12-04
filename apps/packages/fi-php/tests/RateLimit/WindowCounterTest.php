<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\RateLimit;

use FreeIntelligence\Persistence\FixedClock;
use FreeIntelligence\RateLimit\ClientIp;
use FreeIntelligence\RateLimit\MemoryCounterStore;
use FreeIntelligence\RateLimit\TransientCounterStore;
use FreeIntelligence\RateLimit\WindowCounter;
use PHPUnit\Framework\TestCase;

final class WindowCounterTest extends TestCase {

	public function test_allows_max_uses_then_denies(): void {
		$counter = new WindowCounter( new MemoryCounterStore( FixedClock::at( '2026-12-04 10:00:00' ) ) );
		$this->assertTrue( $counter->allows( 'otp|ana', 3, 900 ) );
		$this->assertTrue( $counter->allows( 'otp|ana', 3, 900 ) );
		$this->assertTrue( $counter->allows( 'otp|ana', 3, 900 ) );
		$this->assertFalse( $counter->allows( 'otp|ana', 3, 900 ) );
		$this->assertTrue( $counter->allows( 'otp|bea', 3, 900 ) );
	}

	public function test_the_window_runs_from_the_last_allowed_use(): void {
		$clock   = FixedClock::at( '2026-12-04 10:00:00' );
		$counter = new WindowCounter( new MemoryCounterStore( $clock ) );
		$this->assertTrue( $counter->allows( 'k', 2, 60 ) );
		$clock->advance( 50 );
		$this->assertTrue( $counter->allows( 'k', 2, 60 ) );
		$clock->advance( 50 );
		$this->assertFalse( $counter->allows( 'k', 2, 60 ) );
		$clock->advance( 10 );
		$this->assertTrue( $counter->allows( 'k', 2, 60 ) );
	}

	public function test_a_denied_use_writes_nothing(): void {
		$writes  = 0;
		$store   = new TransientCounterStore(
			'shop_cl_',
			static fn( string $name ): mixed => '5',
			static function () use ( &$writes ): void {
				++$writes;
			}
		);
		$this->assertFalse( ( new WindowCounter( $store ) )->allows( 'k', 5, 60 ) );
		$this->assertSame( 0, $writes );
	}

	public function test_transients_are_named_by_prefix_and_hash_and_carry_the_ttl(): void {
		$stored = array();
		$store  = new TransientCounterStore(
			'shop_cl_',
			static fn( string $name ): mixed => $stored[ $name ][0] ?? false,
			static function ( string $name, mixed $value, int $ttl ) use ( &$stored ): void {
				$stored[ $name ] = array( $value, $ttl );
			}
		);
		$this->assertSame( 0, $store->get( 'login|ana' ) );
		$this->assertTrue( ( new WindowCounter( $store ) )->allows( 'login|ana', 2, 900 ) );
		$this->assertSame( array( 'shop_cl_' . md5( 'login|ana' ) => array( 1, 900 ) ), $stored );
	}

	public function test_without_wordpress_the_transient_store_asks_for_callables(): void {
		$this->expectException( \LogicException::class );
		new TransientCounterStore( 'shop_cl_' );
	}

	public function test_client_ip_is_remote_addr_when_it_is_an_address(): void {
		$this->assertSame( '203.0.113.7', ClientIp::fromServer( array( 'REMOTE_ADDR' => '203.0.113.7' ) ) );
		$this->assertSame( '2001:db8::1', ClientIp::fromServer( array( 'REMOTE_ADDR' => '2001:db8::1' ) ) );
		$this->assertSame( 'unknown', ClientIp::fromServer( array( 'REMOTE_ADDR' => 'not-an-ip' ) ) );
		$this->assertSame( 'unknown', ClientIp::fromServer( array( 'HTTP_X_FORWARDED_FOR' => '203.0.113.7' ) ) );
		$this->assertSame( 'unknown', ClientIp::fromServer( array( 'REMOTE_ADDR' => array( '1.1.1.1' ) ) ) );
	}
}
