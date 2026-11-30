<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence;

use FreeIntelligence\Persistence\DuplicateKey;
use FreeIntelligence\Persistence\QueryFailed;
use FreeIntelligence\Persistence\WpdbConnection;
use PHPUnit\Framework\TestCase;

final class WpdbConnectionTest extends TestCase {

	private FakeWpdb $wpdb;

	private WpdbConnection $connection;

	protected function setUp(): void {
		$this->wpdb       = new FakeWpdb();
		$this->connection = new WpdbConnection( $this->wpdb );
	}

	public function test_table_names_carry_the_site_prefix(): void {
		$this->wpdb->prefix = 'wp_7_';
		$this->assertSame( 'wp_7_fercea_locks', $this->connection->table( 'fercea_locks' ) );
	}

	public function test_a_row_is_read_through_prepare_as_an_associative_array(): void {
		$this->wpdb->result = array( 'id' => '5', 'name' => 'Ana' );
		$this->assertSame( array( 'id' => '5', 'name' => 'Ana' ), $this->connection->row( 'SELECT * FROM t WHERE id = %d AND name = %s', array( 5, "O'Hara" ) ) );
		$this->assertSame( array( 'get_row', array( "SELECT * FROM t WHERE id = 5 AND name = 'O\\'Hara'", 'ARRAY_A' ) ), $this->wpdb->calls[1] );
	}

	public function test_a_missing_row_is_null(): void {
		$this->assertNull( $this->connection->row( 'SELECT * FROM t WHERE id = %d', array( 9 ) ) );
	}

	public function test_a_statement_without_params_skips_prepare(): void {
		$this->wpdb->result = array( array( 'id' => '1' ) );
		$this->connection->rows( 'SELECT id FROM t' );
		$this->assertSame( array( array( 'get_results', array( 'SELECT id FROM t', 'ARRAY_A' ) ) ), $this->wpdb->calls );
	}

	public function test_rows_column_and_value(): void {
		$this->wpdb->result = array( array( 'id' => '1' ), array( 'id' => '2' ) );
		$this->assertCount( 2, $this->connection->rows( 'SELECT id FROM t WHERE a = %s', array( 'x' ) ) );
		$this->wpdb->result = array( '3', '4' );
		$this->assertSame( array( '3', '4' ), $this->connection->column( 'SELECT id FROM t' ) );
		$this->wpdb->result = '2026-12-01';
		$this->assertSame( '2026-12-01', $this->connection->value( 'SELECT MAX(end) FROM t' ) );
		$this->wpdb->result = null;
		$this->assertNull( $this->connection->value( 'SELECT MAX(end) FROM t' ) );
		$this->assertSame( array(), $this->connection->rows( 'SELECT id FROM t' ) );
	}

	public function test_execute_returns_the_rows_affected(): void {
		$this->wpdb->result = 1;
		$this->assertSame( 1, $this->connection->execute( 'UPDATE t SET status = %s WHERE reference = %s AND status <> %s', array( 'approved', 'R1', 'approved' ) ) );
		$this->wpdb->result = true;
		$this->assertSame( 0, $this->connection->execute( 'TRUNCATE t' ) );
	}

	public function test_insert_returns_the_new_id(): void {
		$this->wpdb->result    = 1;
		$this->wpdb->insert_id = 41;
		$this->assertSame( 41, $this->connection->insert( 'wp_t', array( 'name' => 'Ana', 'reminder' => null ) ) );
		$this->assertSame( array( 'insert', array( 'wp_t', array( 'name' => 'Ana', 'reminder' => null ) ) ), $this->wpdb->calls[0] );
	}

	public function test_a_duplicate_entry_becomes_a_typed_exception(): void {
		$this->wpdb->error = "Duplicate entry '3-2026-12-01 10:00:00-1' for key 'doctor_active_start'";
		try {
			$this->connection->insert( 'wp_appointments', array( 'doctor_id' => 3 ) );
			$this->fail( 'A duplicate key must throw.' );
		} catch ( DuplicateKey $e ) {
			$this->assertSame( DuplicateKey::MYSQL_ERRNO, $e->getCode() );
			$this->assertStringContainsString( 'doctor_active_start', $e->getMessage() );
		}
	}

	public function test_a_duplicate_on_update_or_raw_statement_is_typed_too(): void {
		$this->wpdb->error = "Duplicate entry 'x' for key 'PRIMARY'";
		$this->expectException( DuplicateKey::class );
		$this->connection->execute( 'UPDATE t SET start = %s WHERE id = %d', array( '2026-12-01 10:00:00', 4 ) );
	}

	public function test_any_other_failure_is_a_plain_query_failure(): void {
		$this->wpdb->error = "Table 'wp_t' doesn't exist";
		try {
			$this->connection->insert( 'wp_t', array( 'a' => 1 ) );
			$this->fail( 'A failed insert must throw.' );
		} catch ( QueryFailed $e ) {
			$this->assertNotInstanceOf( DuplicateKey::class, $e );
			$this->assertSame( "Table 'wp_t' doesn't exist", $e->getMessage() );
		}
	}

	public function test_a_failed_read_throws_instead_of_looking_empty(): void {
		$this->wpdb->error = 'Unknown column';
		$this->expectException( QueryFailed::class );
		$this->connection->rows( 'SELECT nope FROM t' );
	}

	public function test_a_false_without_error_text_still_throws_and_says_what_failed(): void {
		$this->wpdb->result = false;
		try {
			$this->connection->execute( 'UPDATE t SET a = %d', array( 1 ) );
			$this->fail( 'A statement wpdb answered false to must throw.' );
		} catch ( QueryFailed $failure ) {
			$this->assertSame( 'Statement failed.', $failure->getMessage() );
		}
		$this->expectExceptionMessage( 'Insert into wp_t failed.' );
		$this->connection->insert( 'wp_t', array( 'a' => 1 ) );
	}

	public function test_whatever_the_driver_hands_over_comes_back_as_strings_and_nulls(): void {
		$this->wpdb->result = array( array( 'id' => 7, 'amount' => 89.5, 'active' => true, 'reminder' => null, 'name' => 'Ana' ) );
		$this->assertSame( array( array( 'id' => '7', 'amount' => '89.5', 'active' => '1', 'reminder' => null, 'name' => 'Ana' ) ), $this->connection->rows( 'SELECT * FROM t' ) );
		$this->wpdb->result = array( 'id' => 7, 'cancelled' => false );
		$this->assertSame( array( 'id' => '7', 'cancelled' => '0' ), $this->connection->row( 'SELECT * FROM t' ) );
		$this->wpdb->result = array( 3, '4', null );
		$this->assertSame( array( '3', '4', null ), $this->connection->column( 'SELECT id FROM t' ) );
		$this->wpdb->result = 12;
		$this->assertSame( '12', $this->connection->value( 'SELECT COUNT(*) FROM t' ) );
	}

	public function test_an_answer_that_is_not_what_was_asked_for_is_a_failure_and_not_a_guess(): void {
		foreach ( array(
			'rows that are not an array'    => fn() => $this->connection->rows( 'SELECT * FROM t' ),
			'a column that is not an array' => fn() => $this->connection->column( 'SELECT id FROM t' ),
		) as $reason => $read ) {
			$this->wpdb->result = 'nonsense';
			try {
				$read();
				$this->fail( "Expected a failure saying: {$reason}" );
			} catch ( QueryFailed $failure ) {
				$this->assertStringContainsString( $reason, $failure->getMessage() );
			}
		}
		$this->wpdb->result = array( 'not a row' );
		try {
			$this->connection->rows( 'SELECT * FROM t' );
			$this->fail( 'A row that is not an array must fail.' );
		} catch ( QueryFailed $failure ) {
			$this->assertStringContainsString( 'a row that is not an array', $failure->getMessage() );
		}
		$this->wpdb->result = new \stdClass();
		$this->expectExceptionMessage( 'not a scalar: stdClass' );
		$this->connection->value( 'SELECT 1' );
	}

	public function test_errors_are_suppressed_during_a_call_and_restored_after(): void {
		$this->wpdb->suppress_errors( false );
		$this->wpdb->error = 'boom';
		try {
			$this->connection->execute( 'DELETE FROM t' );
		} catch ( QueryFailed ) {
			$this->assertFalse( $this->wpdb->suppressing() );
		}
		$this->wpdb->suppress_errors( true );
		try {
			$this->connection->execute( 'DELETE FROM t' );
		} catch ( QueryFailed $failure ) {
			$this->assertSame( 'boom', $failure->getMessage() );
			$this->assertTrue( $this->wpdb->suppressing(), 'The setting the caller had comes back.' );
		}
	}

	public function test_a_prepare_that_refuses_throws(): void {
		$this->wpdb->prepared = null;
		try {
			$this->connection->row( 'SELECT * FROM t WHERE id = %d', array( 1 ) );
			$this->fail( 'A statement wpdb could not prepare must not run.' );
		} catch ( QueryFailed $failure ) {
			$this->assertSame( 'Could not prepare: SELECT * FROM t WHERE id = %d', $failure->getMessage() );
			$this->assertSame( array( 'prepare' ), array_column( $this->wpdb->calls, 0 ), 'Nothing reached the database.' );
		}
	}

	public function test_like_escaping_and_charset_come_from_wpdb(): void {
		$this->assertSame( '50\\% off\\_now', $this->connection->escapeLike( '50% off_now' ) );
		$this->assertStringStartsWith( 'DEFAULT CHARACTER SET utf8mb4', $this->connection->charsetCollate() );
	}

	public function test_duplicate_detection_reads_the_errno_or_the_message(): void {
		$this->assertTrue( DuplicateKey::matches( 1062, '' ) );
		$this->assertTrue( DuplicateKey::matches( 0, "Duplicate entry 'a' for key 'PRIMARY'" ) );
		$this->assertTrue( DuplicateKey::matches( 0, 'UNIQUE constraint failed: wp_fercea_locks.lock_key' ) );
		$this->assertFalse( DuplicateKey::matches( 1146, "Table 'x' doesn't exist" ) );
	}
}
