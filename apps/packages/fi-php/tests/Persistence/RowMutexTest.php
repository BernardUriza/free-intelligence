<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence;

use FreeIntelligence\Persistence\MutexBusy;
use FreeIntelligence\Persistence\QueryFailed;
use FreeIntelligence\Persistence\RowMutex;
use FreeIntelligence\Persistence\Testing\MemoryMutex;
use FreeIntelligence\Persistence\Testing\RecordingConnection;
use PHPUnit\Framework\TestCase;

final class RowMutexTest extends TestCase {

	private const LOCK_ROW = 'SELECT lock_key FROM wp_shop_mutexes WHERE lock_key = %s FOR UPDATE';
	private const READ     = 'SELECT @@SESSION.innodb_lock_wait_timeout';
	private const LIMIT    = 'SET SESSION innodb_lock_wait_timeout = %d';

	private static function mutex( RecordingConnection $db, int $wait = RowMutex::WAIT_SECONDS ): RowMutex {
		return new RowMutex( $db, 'shop_mutexes', $wait );
	}

	public function test_the_work_runs_between_the_locking_read_and_the_commit(): void {
		$db     = ( new RecordingConnection() )->reply( '50', 0, 0, 'doctor-3' );
		$mutex  = self::mutex( $db );
		$inside = null;
		$result = $mutex->hold(
			'doctor-3',
			function () use ( $db, $mutex, &$inside ): string {
				$inside = array( $mutex->holding(), count( $db->calls() ) );
				return 'saved';
			}
		);
		$this->assertSame( 'saved', $result );
		$this->assertSame( array( true, 4 ), $inside );
		$this->assertFalse( $mutex->holding() );
		$this->assertSame( array( self::READ, self::LIMIT, 'START TRANSACTION', self::LOCK_ROW, 'COMMIT', self::LIMIT ), $db->statements() );
		$this->assertSame( array( 5 ), $db->calls()[1]['params'] );
		$this->assertSame( array( 'doctor-3' ), $db->calls()[3]['params'] );
		$this->assertSame( array( 50 ), $db->calls()[5]['params'] );
	}

	public function test_a_key_never_used_gets_its_row_outside_the_transaction_and_is_locked_on_the_second_try(): void {
		$db = ( new RecordingConnection() )->reply( '50', 0, 0, null, 0, 1, 0, 'doctor-3' );
		self::mutex( $db )->hold( 'doctor-3', fn() => null );
		$this->assertSame(
			array( self::READ, self::LIMIT, 'START TRANSACTION', self::LOCK_ROW, 'ROLLBACK', 'INSERT IGNORE INTO wp_shop_mutexes (lock_key) VALUES (%s)', 'START TRANSACTION', self::LOCK_ROW, 'COMMIT', self::LIMIT ),
			$db->statements()
		);
	}

	public function test_work_that_throws_is_rolled_back_and_the_exception_kept(): void {
		$db    = ( new RecordingConnection() )->reply( '50', 0, 0, 'doctor-3' );
		$mutex = self::mutex( $db );
		try {
			$mutex->hold( 'doctor-3', fn() => throw new \DomainException( 'slot taken' ) );
			$this->fail( 'The exception of the work must reach the caller.' );
		} catch ( \DomainException $failure ) {
			$this->assertSame( 'slot taken', $failure->getMessage() );
		}
		$this->assertFalse( $mutex->holding() );
		$this->assertSame( array( self::READ, self::LIMIT, 'START TRANSACTION', self::LOCK_ROW, 'ROLLBACK', self::LIMIT ), $db->statements() );
	}

	public function test_a_lock_wait_timeout_or_a_deadlock_means_busy_and_the_work_never_runs(): void {
		foreach ( array( 1205, 1213 ) as $errno ) {
			$db  = ( new RecordingConnection() )->reply( '50', 0, 0, new QueryFailed( 'Lock wait timeout exceeded', $errno ) );
			$ran = false;
			try {
				self::mutex( $db )->hold(
					'doctor-3',
					function () use ( &$ran ): void {
						$ran = true;
					}
				);
				$this->fail( "Error {$errno} must answer busy." );
			} catch ( MutexBusy $busy ) {
				$this->assertSame( $errno, $busy->getPrevious()?->getCode() );
			}
			$this->assertFalse( $ran );
			$this->assertSame( array( self::READ, self::LIMIT, 'START TRANSACTION', self::LOCK_ROW, 'ROLLBACK', self::LIMIT ), $db->statements() );
		}
	}

	public function test_any_other_database_failure_is_not_disguised_as_busy(): void {
		$db = ( new RecordingConnection() )->reply( '50', 0, 0, new QueryFailed( "Table 'wp_shop_mutexes' doesn't exist", 1146 ) );
		$this->expectException( QueryFailed::class );
		$this->expectExceptionCode( 1146 );
		self::mutex( $db )->hold( 'doctor-3', fn() => null );
	}

	public function test_a_database_without_the_session_variable_is_left_as_it_was(): void {
		$db = ( new RecordingConnection() )->reply( null, 0, 0, 'doctor-3' );
		self::mutex( $db, 2 )->hold( 'doctor-3', fn() => null );
		$this->assertSame( array( self::READ, self::LIMIT, 'START TRANSACTION', self::LOCK_ROW, 'COMMIT' ), $db->statements() );
		$this->assertSame( array( 2 ), $db->calls()[1]['params'] );
	}

	public function test_a_second_hold_inside_the_first_is_refused(): void {
		$db    = ( new RecordingConnection() )->reply( '50', 0, 0, 'a' );
		$mutex = self::mutex( $db );
		$this->expectException( \LogicException::class );
		$mutex->hold( 'a', fn() => $mutex->hold( 'b', fn() => null ) );
	}

	public function test_keys_and_waits_are_checked_before_anything_is_sent(): void {
		$db = new RecordingConnection();
		foreach ( array( '', str_repeat( 'k', 65 ) ) as $key ) {
			try {
				self::mutex( $db )->hold( $key, fn() => null );
				$this->fail( "Accepted the key [{$key}]." );
			} catch ( \InvalidArgumentException ) {
				$this->assertSame( array(), $db->calls() );
			}
		}
		$this->expectException( \InvalidArgumentException::class );
		self::mutex( $db, 0 );
	}

	public function test_it_carries_its_own_create_table_on_innodb(): void {
		$sql = self::mutex( new RecordingConnection() )->createStatement();
		$this->assertStringStartsWith( 'CREATE TABLE wp_shop_mutexes (', $sql );
		$this->assertStringContainsString( 'lock_key varchar(64) NOT NULL', $sql );
		$this->assertStringContainsString( 'PRIMARY KEY  (lock_key)', $sql );
		$this->assertStringEndsWith( ') ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;', $sql );
	}

	public function test_the_memory_mutex_runs_the_work_and_answers_busy_for_an_occupied_key(): void {
		$mutex = new MemoryMutex();
		$this->assertTrue( $mutex->hold( 'a', fn(): bool => $mutex->holding() ) );
		$this->assertFalse( $mutex->holding() );
		$this->assertSame( array( 'a' ), $mutex->held() );
		$mutex->occupy( 'a' );
		try {
			$mutex->hold( 'a', fn() => $this->fail( 'An occupied key must not run the work.' ) );
		} catch ( MutexBusy ) {
			$this->assertSame( 1, $mutex->free( 'a' )->hold( 'a', fn(): int => 1 ) );
		}
	}

	public function test_a_table_name_that_is_not_an_identifier_is_refused(): void {
		$this->expectException( \InvalidArgumentException::class );
		new RowMutex( new RecordingConnection(), 'mutexes; DROP TABLE wp_users' );
	}

	public function test_when_the_rollback_fails_too_the_first_failure_is_the_one_reported(): void {
		$db = ( new RecordingConnection() )->reply( '50', 0, 0, 'k', new QueryFailed( 'commit lost', 2006 ), new QueryFailed( 'server has gone away', 2006 ), new QueryFailed( 'still gone', 2006 ) );
		try {
			self::mutex( $db )->hold( 'k', fn() => 'done' );
			$this->fail( 'A commit that failed must surface.' );
		} catch ( QueryFailed $failure ) {
			$this->assertSame( 'commit lost', $failure->getMessage() );
		}
		$this->assertSame( 'ROLLBACK', $db->statements()[5] );
	}

	public function test_it_is_free_again_after_a_failure(): void {
		$mutex = self::mutex( ( new RecordingConnection() )->reply( '50', 0, 0, 'k' ) );
		try {
			$mutex->hold( 'k', fn() => throw new \DomainException( 'no' ) );
		} catch ( \DomainException ) {
			$this->assertFalse( $mutex->holding() );
		}
	}
}
