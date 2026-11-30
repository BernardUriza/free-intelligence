<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence;

use FreeIntelligence\Persistence\DuplicateKey;
use FreeIntelligence\Persistence\FixedClock;
use FreeIntelligence\Persistence\QueryFailed;
use FreeIntelligence\Persistence\TableLockStore;
use FreeIntelligence\Persistence\Testing\RecordingConnection;
use PHPUnit\Framework\TestCase;

final class TableLockStoreTest extends TestCase {

	private LockTable $table;

	private FixedClock $clock;

	private TableLockStore $locks;

	protected function setUp(): void {
		$this->table = new LockTable();
		$this->clock = FixedClock::at( '2026-12-01 10:00:00' );
		$this->locks = new TableLockStore( $this->table, $this->clock, 'fercea_locks' );
	}

	public function test_a_free_key_is_taken_until_its_expiry(): void {
		$this->assertTrue( $this->locks->acquire( 'doctor-3', 'owner-a', 30 ) );
		$this->assertSame( array( 'doctor-3' => array( 'owner' => 'owner-a', 'expires' => '2026-12-01 10:00:30' ) ), $this->table->rows );
	}

	public function test_a_live_lock_keeps_everyone_else_out(): void {
		$this->locks->acquire( 'doctor-3', 'owner-a', 30 );
		$this->clock->advance( 29 );
		$this->assertFalse( $this->locks->acquire( 'doctor-3', 'owner-b', 30 ) );
		$this->assertFalse( $this->locks->acquire( 'doctor-3', 'owner-a', 30 ) );
		$this->assertTrue( $this->locks->acquire( 'doctor-4', 'owner-b', 30 ) );
	}

	public function test_at_the_exact_expiry_second_the_lock_still_holds(): void {
		$this->locks->acquire( 'doctor-3', 'owner-a', 30 );
		$this->clock->advance( 30 );
		$this->assertFalse( $this->locks->acquire( 'doctor-3', 'owner-b', 30 ) );
	}

	public function test_an_expired_lock_is_taken_over(): void {
		$this->locks->acquire( 'doctor-3', 'owner-a', 30 );
		$this->clock->advance( 31 );
		$this->assertTrue( $this->locks->acquire( 'doctor-3', 'owner-b', 30 ) );
		$this->assertSame( 'owner-b', $this->table->rows['doctor-3']['owner'] );
	}

	public function test_release_only_frees_your_own_lock(): void {
		$this->locks->acquire( 'doctor-3', 'owner-a', 30 );
		$this->clock->advance( 31 );
		$this->locks->acquire( 'doctor-3', 'owner-b', 30 );
		$this->locks->release( 'doctor-3', 'owner-a' );
		$this->assertSame( 'owner-b', $this->table->rows['doctor-3']['owner'] );
		$this->locks->release( 'doctor-3', 'owner-b' );
		$this->assertTrue( $this->locks->acquire( 'doctor-3', 'owner-c', 30 ) );
	}

	public function test_prune_removes_only_expired_locks(): void {
		$this->locks->acquire( 'a', 'owner-a', 10 );
		$this->locks->acquire( 'b', 'owner-b', 60 );
		$this->clock->advance( 11 );
		$this->assertSame( 1, $this->locks->pruneExpired() );
		$this->assertSame( array( 'b' ), array_keys( $this->table->rows ) );
	}

	public function test_times_are_written_in_utc_whatever_the_clock_zone(): void {
		$clock = new FixedClock( new \DateTimeImmutable( '2026-12-01 04:00:00', new \DateTimeZone( 'America/Mexico_City' ) ) );
		( new TableLockStore( $this->table, $clock, 'fercea_locks' ) )->acquire( 'k', 'o', 5 );
		$this->assertSame( '2026-12-01 10:00:05', $this->table->rows['k']['expires'] );
	}

	public function test_the_statements_it_sends(): void {
		$db    = new RecordingConnection();
		$locks = new TableLockStore( $db, $this->clock, 'fercea_locks' );
		$locks->acquire( 'doctor-3', 'owner-a', 30 );
		$this->assertSame(
			array(
				array( 'method' => 'execute', 'sql' => 'DELETE FROM wp_fercea_locks WHERE lock_key = %s AND expires < %s', 'params' => array( 'doctor-3', '2026-12-01 10:00:00' ) ),
				array( 'method' => 'insert', 'table' => 'wp_fercea_locks', 'data' => array( 'lock_key' => 'doctor-3', 'owner' => 'owner-a', 'expires' => '2026-12-01 10:00:30' ) ),
			),
			$db->calls()
		);
	}

	public function test_a_failure_other_than_a_held_lock_is_not_swallowed(): void {
		$db = ( new RecordingConnection() )->reply( 0, new QueryFailed( "Table 'wp_fercea_locks' doesn't exist" ) );
		$this->expectException( QueryFailed::class );
		( new TableLockStore( $db, $this->clock, 'fercea_locks' ) )->acquire( 'k', 'o', 5 );
	}

	public function test_a_duplicate_reported_by_the_database_means_held(): void {
		$db = ( new RecordingConnection() )->reply( 0, new DuplicateKey( 'Duplicate entry' ) );
		$this->assertFalse( ( new TableLockStore( $db, $this->clock ) )->acquire( 'k', 'o', 5 ) );
	}

	public function test_keys_owners_and_lifetimes_are_checked(): void {
		foreach ( array( array( '', 'o', 5 ), array( str_repeat( 'k', 65 ), 'o', 5 ), array( 'k', '', 5 ), array( 'k', str_repeat( 'o', 33 ), 5 ), array( 'k', 'o', 0 ) ) as [ $key, $owner, $ttl ] ) {
			try {
				$this->locks->acquire( $key, $owner, $ttl );
				$this->fail( "Accepted {$key} / {$owner} / {$ttl}." );
			} catch ( \InvalidArgumentException ) {
				$this->assertSame( array(), $this->table->rows );
			}
		}
	}

	public function test_it_carries_its_own_create_table(): void {
		$sql = $this->locks->createStatement();
		$this->assertStringStartsWith( 'CREATE TABLE wp_fercea_locks (', $sql );
		$this->assertStringContainsString( 'lock_key varchar(64) NOT NULL', $sql );
		$this->assertStringContainsString( 'owner varchar(32) NOT NULL', $sql );
		$this->assertStringContainsString( 'PRIMARY KEY  (lock_key)', $sql );
		$this->assertStringEndsWith( ') DEFAULT CHARACTER SET utf8mb4;', $sql );
	}
}
