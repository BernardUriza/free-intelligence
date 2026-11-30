<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence;

use FreeIntelligence\Persistence\Condition;
use FreeIntelligence\Persistence\Hydrator;
use FreeIntelligence\Persistence\Increment;
use FreeIntelligence\Persistence\QueryFailed;
use FreeIntelligence\Persistence\TableGateway;
use FreeIntelligence\Persistence\Testing\RecordingConnection;
use PHPUnit\Framework\TestCase;

final class TableGatewayTest extends TestCase {

	private RecordingConnection $db;

	private TableGateway $payments;

	protected function setUp(): void {
		$this->db       = new RecordingConnection( 'wp_' );
		$this->payments = new TableGateway( $this->db, 'fercea_payments' );
	}

	public function test_find_looks_up_the_primary_key(): void {
		$this->db->reply( array( array( 'id' => '5' ) ) );
		$this->assertSame( array( 'id' => '5' ), $this->payments->find( 5 ) );
		$this->assertSame(
			array( 'method' => 'rows', 'sql' => 'SELECT * FROM `wp_fercea_payments` WHERE `id` = %d LIMIT %d', 'params' => array( 5, 1 ) ),
			$this->db->calls()[0]
		);
	}

	public function test_a_missing_row_is_null(): void {
		$this->assertNull( $this->payments->find( 99 ) );
	}

	public function test_a_custom_primary_key(): void {
		$locks = new TableGateway( $this->db, 'fercea_locks', 'lock_key' );
		$locks->find( 'doctor-3' );
		$this->assertSame( 'SELECT * FROM `wp_fercea_locks` WHERE `lock_key` = %s LIMIT %d', $this->db->statements()[0] );
	}

	public function test_find_by_maps_null_lists_and_types_to_sql(): void {
		$this->payments->findBy(
			array( 'email' => 'a@b.co', 'refunded' => null, 'status' => array( 'approved', 'refunded' ), 'active' => true, 'amount' => 9.5 ),
			array( 'created' => 'desc', 'id' => 'DESC' ),
			50
		);
		$call = $this->db->calls()[0];
		$this->assertSame(
			'SELECT * FROM `wp_fercea_payments` WHERE `email` = %s AND `refunded` IS NULL AND `status` IN (%s, %s) AND `active` = %d AND `amount` = %f'
			. ' ORDER BY `created` DESC, `id` DESC LIMIT %d',
			$call['sql']
		);
		$this->assertSame( array( 'a@b.co', 'approved', 'refunded', 1, 9.5, 50 ), $call['params'] );
	}

	public function test_an_empty_in_list_matches_nothing(): void {
		$this->payments->findBy( array( 'doctor_id' => array() ) );
		$this->assertSame( 'SELECT * FROM `wp_fercea_payments` WHERE 1 = 0', $this->db->statements()[0] );
	}

	public function test_no_criteria_selects_the_whole_table(): void {
		$this->payments->findBy();
		$this->assertSame( 'SELECT * FROM `wp_fercea_payments`', $this->db->statements()[0] );
	}

	public function test_find_one_by_takes_the_first(): void {
		$this->db->reply( array( array( 'reference' => 'R1' ) ) );
		$this->assertSame( array( 'reference' => 'R1' ), $this->payments->findOneBy( array( 'reference' => 'R1' ) ) );
	}

	public function test_column_names_are_checked(): void {
		$this->expectException( \InvalidArgumentException::class );
		$this->payments->findBy( array( 'id; DROP TABLE x' => 1 ) );
	}

	public function test_order_direction_is_checked(): void {
		$this->expectException( \InvalidArgumentException::class );
		$this->payments->findBy( array(), array( 'id' => 'sideways' ) );
	}

	public function test_table_names_are_checked(): void {
		$this->expectException( \InvalidArgumentException::class );
		new TableGateway( $this->db, 'payments`; --' );
	}

	public function test_an_insert_goes_to_the_prefixed_table_with_booleans_as_integers(): void {
		$this->assertSame( 1, $this->payments->insert( array( 'reference' => 'R1', 'first_visit' => false ) ) );
		$this->assertSame( array( array( 'method' => 'insert', 'table' => 'wp_fercea_payments', 'data' => array( 'reference' => 'R1', 'first_visit' => 0 ) ) ), $this->db->calls() );
		$this->assertSame( 'wp_fercea_payments', $this->payments->name() );
	}

	public function test_an_update_is_one_statement_with_its_guard_and_answers_the_rows_changed(): void {
		$this->db->reply( 1, 0 );
		$changes  = array( 'status' => 'approved', 'external_payment' => 'mp-1' );
		$criteria = array( 'reference' => 'R1', Condition::ne( 'status', 'approved' ) );
		$this->assertSame( 1, $this->payments->update( $changes, $criteria ) );
		$this->assertSame( 0, $this->payments->update( $changes, $criteria ) );
		$this->assertSame(
			array( 'method' => 'execute', 'sql' => 'UPDATE `wp_fercea_payments` SET `status` = %s, `external_payment` = %s WHERE `reference` = %s AND `status` <> %s', 'params' => array( 'approved', 'mp-1', 'R1', 'approved' ) ),
			$this->db->calls()[0]
		);
		$this->assertCount( 2, $this->db->calls() );
	}

	public function test_an_update_sets_null_adds_to_a_column_and_compares_two_columns(): void {
		$this->payments->update( array( 'reminder' => null, 'start' => '2026-12-02 09:00:00' ), array( 'id' => 7, 'status' => 'confirmed' ) );
		$this->payments->update( array( 'used_checkups' => new Increment() ), array( 'id' => 7, 'refunded' => null, Condition::columns( 'used_checkups', '<', 'included_checkups' ) ) );
		$this->payments->update( array( 'used_checkups' => new Increment( 2 ) ), array( 'id' => 7 ) );
		$this->assertSame(
			array(
				'UPDATE `wp_fercea_payments` SET `reminder` = NULL, `start` = %s WHERE `id` = %d AND `status` = %s',
				'UPDATE `wp_fercea_payments` SET `used_checkups` = `used_checkups` + %d WHERE `id` = %d AND `refunded` IS NULL AND `used_checkups` < `included_checkups`',
				'UPDATE `wp_fercea_payments` SET `used_checkups` = `used_checkups` + %d WHERE `id` = %d',
			),
			$this->db->statements()
		);
		$this->assertSame( array( '2026-12-02 09:00:00', 7, 'confirmed' ), $this->db->calls()[0]['params'] );
		$this->assertSame( array( 1, 7 ), $this->db->calls()[1]['params'] );
		$this->assertSame( array( 2, 7 ), $this->db->calls()[2]['params'] );
	}

	public function test_a_write_without_criteria_or_without_changes_is_refused_before_anything_is_sent(): void {
		foreach ( array(
			fn() => $this->payments->update( array( 'status' => 'pending' ), array() ),
			fn() => $this->payments->update( array(), array( 'id' => 1 ) ),
			fn() => $this->payments->delete( array() ),
			fn() => $this->payments->upsert( array( 'id' => 1 ), array() ),
			fn() => $this->payments->upsert( array( 'id' => 1 ), array( 'status' ) ),
			fn() => $this->payments->replace( array() ),
			fn() => $this->payments->select( array() ),
		) as $refused ) {
			try {
				$refused();
				$this->fail( 'The call had to be refused.' );
			} catch ( \InvalidArgumentException ) {
				$this->assertSame( array(), $this->db->calls() );
			}
		}
	}

	public function test_a_delete_takes_conditions_and_answers_the_rows_deleted(): void {
		$this->db->reply( 3 );
		$this->assertSame( 3, $this->payments->delete( array( 'doctor_id' => 4, Condition::ne( 'batch', 'b2' ) ) ) );
		$this->payments->delete( array( Condition::lt( 'expires', '2026-11-28 16:00:00' ) ) );
		$this->assertSame(
			array( 'DELETE FROM `wp_fercea_payments` WHERE `doctor_id` = %d AND `batch` <> %s', 'DELETE FROM `wp_fercea_payments` WHERE `expires` < %s' ),
			$this->db->statements()
		);
		$this->assertSame( array( 4, 'b2' ), $this->db->calls()[0]['params'] );
	}

	public function test_comparisons_ranges_and_not_null_join_the_equalities_in_order(): void {
		$this->payments->findBy(
			array(
				'status'   => 'confirmed',
				'active'   => 1,
				Condition::ne( 'email', '' ),
				'reminder' => null,
				Condition::gt( 'start', '2026-12-01 09:00:00' ),
				Condition::lte( 'start', '2026-12-02 09:00:00' ),
				Condition::gte( 'end', '2026-12-01' ),
				Condition::lt( 'amount', 9.5 ),
				Condition::notNull( 'cancelled' ),
			),
			array( 'end' => 'DESC', 'id' => 'DESC' ),
			50
		);
		$call = $this->db->calls()[0];
		$this->assertSame(
			'SELECT * FROM `wp_fercea_payments` WHERE `status` = %s AND `active` = %d AND `email` <> %s AND `reminder` IS NULL AND `start` > %s AND `start` <= %s AND `end` >= %s AND `amount` < %f AND `cancelled` IS NOT NULL ORDER BY `end` DESC, `id` DESC LIMIT %d',
			$call['sql']
		);
		$this->assertSame( array( 'confirmed', 1, '', '2026-12-01 09:00:00', '2026-12-02 09:00:00', '2026-12-01', 9.5, 50 ), $call['params'] );
	}

	public function test_chosen_columns_one_column_distinct_values_existence_and_maximum(): void {
		$this->db->reply( array( array( 'start' => 'a', 'end' => 'b' ) ), array( '3', '4' ), array( 'gold', 'plus' ), '1', null, '2027-01-31', null );
		$overlap = array( 'doctor_id' => array( 3, 4 ), Condition::gt( 'end', 'x' ), Condition::lt( 'start', 'y' ) );
		$this->assertSame( array( array( 'start' => 'a', 'end' => 'b' ) ), $this->payments->select( array( 'start', 'end' ), $overlap ) );
		$this->assertSame( array( '3', '4' ), $this->payments->pluck( 'id', array( 'email' => 'a@b.mx' ), array( 'end' => 'ASC' ) ) );
		$this->assertSame( array( 'gold', 'plus' ), $this->payments->distinct( 'plan', array( Condition::ne( 'plan', '' ) ), array( 'plan' => 'ASC' ) ) );
		$this->assertTrue( $this->payments->exists( array( 'active' => 1, Condition::ne( 'id', 9 ) ) ) );
		$this->assertFalse( $this->payments->exists( array( 'active' => 1 ) ) );
		$this->assertSame( '2027-01-31', $this->payments->max( 'end', array( 'email' => 'a@b.mx', 'refunded' => null ) ) );
		$this->assertNull( $this->payments->max( 'end' ) );
		$this->assertSame(
			array(
				'SELECT `start`, `end` FROM `wp_fercea_payments` WHERE `doctor_id` IN (%d, %d) AND `end` > %s AND `start` < %s',
				'SELECT `id` FROM `wp_fercea_payments` WHERE `email` = %s ORDER BY `end` ASC',
				'SELECT DISTINCT `plan` FROM `wp_fercea_payments` WHERE `plan` <> %s ORDER BY `plan` ASC',
				'SELECT 1 FROM `wp_fercea_payments` WHERE `active` = %d AND `id` <> %d LIMIT %d',
				'SELECT 1 FROM `wp_fercea_payments` WHERE `active` = %d LIMIT %d',
				'SELECT MAX(`end`) FROM `wp_fercea_payments` WHERE `email` = %s AND `refunded` IS NULL',
				'SELECT MAX(`end`) FROM `wp_fercea_payments`',
			),
			$this->db->statements()
		);
		$this->assertSame( array( 'rows', 'column', 'column', 'value', 'value', 'value', 'value' ), array_column( $this->db->calls(), 'method' ) );
		$this->assertSame( array( 1, 9, 1 ), $this->db->calls()[3]['params'] );
	}

	public function test_a_search_looks_in_every_column_and_its_wildcards_match_themselves(): void {
		$this->payments->findBy( array( 'type' => 'checkup', Condition::contains( array( 'email', 'name', 'phone' ), '50%_x' ) ), array(), 10 );
		$call = $this->db->calls()[0];
		$this->assertSame( 'SELECT * FROM `wp_fercea_payments` WHERE `type` = %s AND (`email` LIKE %s OR `name` LIKE %s OR `phone` LIKE %s) LIMIT %d', $call['sql'] );
		$this->assertSame( array( 'checkup', '%50\\%\\_x%', '%50\\%\\_x%', '%50\\%\\_x%', 10 ), $call['params'] );
		$this->expectException( \InvalidArgumentException::class );
		Condition::contains( array(), 'x' );
	}

	public function test_not_exists_ties_the_inner_row_to_the_one_being_selected(): void {
		$this->payments->findBy(
			array(
				'cancelled' => null,
				Condition::lte( 'start', '2026-12-01' ),
				$this->payments->notExists( array( Condition::outer( 'email', '=', 'email' ), Condition::outer( 'start', '>', 'end' ), 'refunded' => null, Condition::gt( 'id', 0 ) ) ),
			),
			array( 'end' => 'ASC' )
		);
		$call = $this->db->calls()[0];
		$this->assertSame(
			'SELECT o.* FROM `wp_fercea_payments` o WHERE o.`cancelled` IS NULL AND o.`start` <= %s AND NOT EXISTS ( SELECT 1 FROM `wp_fercea_payments` i WHERE i.`email` = o.`email` AND i.`start` > o.`end` AND i.`refunded` IS NULL AND i.`id` > %d ) ORDER BY o.`end` ASC',
			$call['sql']
		);
		$this->assertSame( array( '2026-12-01', 0 ), $call['params'] );
	}

	public function test_a_condition_out_of_its_place_is_refused(): void {
		foreach ( array(
			fn() => $this->payments->findBy( array( Condition::outer( 'email', '=', 'email' ) ) ),
			fn() => $this->payments->update( array( 'a' => 1 ), array( $this->payments->notExists( array( 'id' => 1 ) ) ) ),
			fn() => $this->payments->findBy( array( $this->payments->notExists( array( $this->payments->notExists( array( 'id' => 1 ) ) ) ) ) ),
		) as $misplaced ) {
			try {
				$misplaced();
				$this->fail( 'The condition had to be refused.' );
			} catch ( \LogicException ) {
				$this->assertSame( array(), $this->db->calls() );
			}
		}
		foreach ( array( fn() => Condition::columns( 'a', 'LIKE', 'b' ), fn() => $this->payments->findBy( array( 'not a condition' ) ), fn() => $this->payments->findBy( array( Condition::gt( 'a; DROP', 1 ) ) ) ) as $invalid ) {
			try {
				$invalid();
				$this->fail( 'The input had to be refused.' );
			} catch ( \InvalidArgumentException ) {
				$this->assertSame( array(), $this->db->calls() );
			}
		}
	}

	public function test_an_upsert_overwrites_only_the_named_columns_and_a_replace_writes_the_whole_row(): void {
		$states = new TableGateway( $this->db, 'fercea_states', 'doctor_id' );
		$this->db->reply( 1, 2 );
		$this->assertSame( 1, $states->upsert( array( 'doctor_id' => 4, 'attempt' => '2026-12-01 10:00:00', 'error' => 'down' ), array( 'attempt', 'error', 'attempt' ) ) );
		$this->assertSame( 2, $states->replace( array( 'doctor_id' => 4, 'calendar' => 'c@x', 'covered_to' => null, 'error' => '' ) ) );
		$this->assertSame(
			array(
				'INSERT INTO `wp_fercea_states` (`doctor_id`, `attempt`, `error`) VALUES (%d, %s, %s) ON DUPLICATE KEY UPDATE `attempt` = %s, `error` = %s',
				'REPLACE INTO `wp_fercea_states` (`doctor_id`, `calendar`, `covered_to`, `error`) VALUES (%d, %s, NULL, %s)',
			),
			$this->db->statements()
		);
		$this->assertSame( array( 4, '2026-12-01 10:00:00', 'down', '2026-12-01 10:00:00', 'down' ), $this->db->calls()[0]['params'] );
		$this->assertSame( array( 4, 'c@x', '' ), $this->db->calls()[1]['params'] );
	}

	public function test_an_upsert_or_a_replace_that_cannot_find_its_row_is_refused_with_the_reason(): void {
		$states = new TableGateway( $this->db, 'fercea_states', 'doctor_id' );
		foreach ( array(
			'names the columns it overwrites'  => fn() => $states->upsert( array( 'doctor_id' => 4, 'error' => 'x' ), array() ),
			'not in it: status, plan'           => fn() => $states->upsert( array( 'doctor_id' => 4, 'error' => 'x' ), array( 'status', 'error', 'plan' ) ),
			'leaves none to be the key'         => fn() => $states->upsert( array( 'doctor_id' => 4, 'error' => 'x' ), array( 'doctor_id', 'error' ) ),
			'by its primary key doctor_id'      => fn() => $states->replace( array( 'calendar' => 'c@x' ) ),
			'by its primary key doctor_id;'     => fn() => $states->replace( array( 'doctor_id' => null, 'calendar' => 'c@x' ) ),
			'by its primary key id'             => fn() => $this->payments->replace( array( 'reference' => 'R1' ) ),
			'not in it: error'                  => fn() => $states->upsert( array(), array( 'error' ) ),
		) as $reason => $refused ) {
			try {
				$refused();
				$this->fail( "Expected a refusal saying: {$reason}" );
			} catch ( \InvalidArgumentException $refusal ) {
				$this->assertStringContainsString( $reason, $refusal->getMessage() );
				$this->assertSame( array(), $this->db->calls() );
			}
		}
	}

	public function test_not_exists_is_refused_everywhere_but_the_criteria_of_a_row_read_and_says_where_it_goes(): void {
		$never = $this->payments->notExists( array( 'id' => 1 ) );
		foreach ( array(
			'exists'  => fn() => $this->payments->exists( array( $never ) ),
			'max'     => fn() => $this->payments->max( 'end', array( $never ) ),
			'update'  => fn() => $this->payments->update( array( 'a' => 1 ), array( $never ) ),
			'delete'  => fn() => $this->payments->delete( array( $never ) ),
		) as $where => $misplaced ) {
			try {
				$misplaced();
				$this->fail( "notExists() had to be refused in {$where}()." );
			} catch ( \LogicException $refusal ) {
				$this->assertStringContainsString( 'findBy(), findOneBy(), select(), pluck() or distinct()', $refusal->getMessage() );
				$this->assertSame( array(), $this->db->calls() );
			}
		}
		try {
			$this->payments->findBy( array( $this->payments->notExists( array( $never ) ) ) );
			$this->fail( 'A nested notExists() had to be refused.' );
		} catch ( \LogicException $refusal ) {
			$this->assertStringContainsString( 'inside another notExists()', $refusal->getMessage() );
		}
		try {
			$this->payments->findBy( array( Condition::outer( 'email', '=', 'email' ) ) );
			$this->fail( 'outer() outside notExists() had to be refused.' );
		} catch ( \LogicException $refusal ) {
			$this->assertStringContainsString( 'only goes inside the criteria of notExists()', $refusal->getMessage() );
		}
		$this->assertSame( array(), $this->db->calls() );
	}

	public function test_not_exists_can_look_in_another_table_and_works_in_every_row_read(): void {
		$events  = new TableGateway( $this->db, 'fercea_events' );
		$unnoted = $events->notExists( array( Condition::outer( 'payment_id', '=', 'id' ), 'type' => 'noted' ) );
		$this->payments->select( array( 'id', 'email' ), array( 'status' => 'approved', $unnoted ), array( 'id' => 'ASC' ), 5 );
		$this->payments->pluck( 'id', array( $unnoted ) );
		$this->payments->distinct( 'email', array( $unnoted ) );
		$this->payments->findOneBy( array( $unnoted ) );
		$inner = 'NOT EXISTS ( SELECT 1 FROM `wp_fercea_events` i WHERE i.`payment_id` = o.`id` AND i.`type` = %s )';
		$this->assertSame(
			array(
				"SELECT o.`id`, o.`email` FROM `wp_fercea_payments` o WHERE o.`status` = %s AND {$inner} ORDER BY o.`id` ASC LIMIT %d",
				"SELECT o.`id` FROM `wp_fercea_payments` o WHERE {$inner}",
				"SELECT DISTINCT o.`email` FROM `wp_fercea_payments` o WHERE {$inner}",
				"SELECT o.* FROM `wp_fercea_payments` o WHERE {$inner} LIMIT %d",
			),
			$this->db->statements()
		);
		$this->assertSame( array( 'approved', 'noted', 5 ), $this->db->calls()[0]['params'] );
	}

	public function test_a_criterion_that_is_malformed_is_refused_with_the_reason(): void {
		foreach ( array(
			'pass it without the key status' => fn() => $this->payments->findBy( array( 'status' => Condition::ne( 'status', 'x' ) ) ),
			'must be a Condition'            => fn() => $this->payments->findBy( array( 'confirmed' ) ),
			'got stdClass'                   => fn() => $this->payments->findBy( array( 'status' => new \stdClass() ) ),
			'got array'                      => fn() => $this->payments->findBy( array( 'status' => array( array( 1 ) ) ) ),
			'Not a valid column'             => fn() => $this->payments->findBy( array( 'a`; DROP' => 1 ) ),
			'Unknown comparison LIKE'        => fn() => Condition::outer( 'a', 'LIKE', 'b' ),
		) as $reason => $malformed ) {
			try {
				$malformed();
				$this->fail( "Expected a refusal saying: {$reason}" );
			} catch ( \InvalidArgumentException $refusal ) {
				$this->assertStringContainsString( $reason, $refusal->getMessage() );
				$this->assertSame( array(), $this->db->calls() );
			}
		}
	}

	public function test_rows_come_back_as_strings_or_null_whatever_the_driver_hands_over(): void {
		$this->db->reply(
			array( array( 'id' => 7, 'amount' => 89.5, 'active' => true, 'cancelled' => false, 'name' => 'Ana', 'reminder' => null ) ),
			array( 3, '4', null, 2.5 ),
			array( array( 'id' => 9 ) ),
			array( true )
		);
		$this->assertSame( array( array( 'id' => '7', 'amount' => '89.5', 'active' => '1', 'cancelled' => '0', 'name' => 'Ana', 'reminder' => null ) ), $this->payments->findBy() );
		$this->assertSame( array( '3', '4', null, '2.5' ), $this->payments->pluck( 'id' ) );
		$this->assertSame( array( 'id' => '9' ), $this->payments->find( 9 ) );
		$this->assertSame( array( '1' ), $this->payments->distinct( 'active' ) );
	}

	public function test_an_answer_that_is_not_rows_of_scalars_is_a_failure_and_not_a_guess(): void {
		foreach ( array(
			'a row that is not an array'     => array( 'not a row' ),
			'not a scalar: array'            => array( array( 'id' => array( 1 ) ) ),
			'not a scalar: stdClass'         => array( array( 'id' => new \stdClass() ) ),
		) as $reason => $answer ) {
			$db = ( new RecordingConnection() )->reply( $answer );
			try {
				( new TableGateway( $db, 'fercea_payments' ) )->findBy();
				$this->fail( "Expected a failure saying: {$reason}" );
			} catch ( QueryFailed $failure ) {
				$this->assertStringContainsString( $reason, $failure->getMessage() );
			}
		}
	}

	public function test_a_table_is_described_and_written_out_for_dbdelta_on_innodb(): void {
		$sql = $this->payments->definition()
			->id()
			->bigint( 'doctor_id' )
			->bigint( 'unit_id', 0 )
			->bigint( 'membership_id', nullable: true )
			->smallint( 'used_checkups', 0 )
			->boolean( 'active', true, nullable: true )
			->boolean( 'first_visit', true )
			->boolean( 'archived', false )
			->string( 'email', 190 )
			->string( 'type', 20, 'consultation' )
			->string( 'insurance', 120, '' )
			->string( 'nickname', 40, nullable: true )
			->char( 'currency', 3, 'MXN' )
			->decimal( 'amount', 10, 2 )
			->date( 'start' )
			->datetime( 'created' )
			->datetime( 'reminder', nullable: true )
			->text( 'message' )
			->text( 'invoice', nullable: true )
			->unique( 'doctor_active_start', array( 'doctor_id', 'start', 'active' ) )
			->index( 'email', array( 'email' ) )
			->statement();
		$this->assertSame(
			"CREATE TABLE wp_fercea_payments (\n\t"
			. implode(
				",\n\t",
				array(
					'id bigint(20) unsigned NOT NULL AUTO_INCREMENT',
					'doctor_id bigint(20) unsigned NOT NULL',
					"unit_id bigint(20) unsigned NOT NULL DEFAULT '0'",
					'membership_id bigint(20) unsigned DEFAULT NULL',
					"used_checkups smallint(5) unsigned NOT NULL DEFAULT '0'",
					"active tinyint(1) DEFAULT '1'",
					"first_visit tinyint(1) NOT NULL DEFAULT '1'",
					"archived tinyint(1) NOT NULL DEFAULT '0'",
					'email varchar(190) NOT NULL',
					"type varchar(20) NOT NULL DEFAULT 'consultation'",
					"insurance varchar(120) NOT NULL DEFAULT ''",
					'nickname varchar(40) DEFAULT NULL',
					"currency char(3) NOT NULL DEFAULT 'MXN'",
					'amount decimal(10,2) NOT NULL',
					'start date NOT NULL',
					'created datetime NOT NULL',
					'reminder datetime DEFAULT NULL',
					'message text NOT NULL',
					'invoice text DEFAULT NULL',
					'PRIMARY KEY  (id)',
					'UNIQUE KEY doctor_active_start (doctor_id,start,active)',
					'KEY email (email)',
				)
			)
			. "\n) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;",
			$sql
		);
	}

	public function test_a_default_takes_what_an_email_a_url_or_a_code_carries_and_nothing_that_ends_a_definition(): void {
		$sql = $this->payments->definition()
			->id()
			->string( 'reply_to', 190, 'citas+web@instituto-fercea.mx' )
			->string( 'site', 190, 'https://fercea.mx/agendar' )
			->string( 'zone', 60, 'America/Mexico_City' )
			->string( 'code', 20, 'A-1:b_2' )
			->statement();
		$this->assertStringContainsString( "reply_to varchar(190) NOT NULL DEFAULT 'citas+web@instituto-fercea.mx',", $sql );
		$this->assertStringContainsString( "site varchar(190) NOT NULL DEFAULT 'https://fercea.mx/agendar',", $sql );
		$this->assertStringContainsString( "zone varchar(60) NOT NULL DEFAULT 'America/Mexico_City',", $sql );
		$this->assertStringContainsString( "code varchar(20) NOT NULL DEFAULT 'A-1:b_2',", $sql );
		foreach ( array( "x'; DROP TABLE wp_users; --", 'a\\', "a'b", 'a"b', 'a,b', 'a;b', 'a(b)', "a\nb", 'a`b', 'a%b', 'ñ' ) as $unsafe ) {
			try {
				$this->payments->definition()->string( 'a', 10, $unsafe );
				$this->fail( "Accepted the default [{$unsafe}]." );
			} catch ( \InvalidArgumentException $refusal ) {
				$this->assertStringContainsString( 'A default takes letters, digits, spaces and _ @ . : / + - only', $refusal->getMessage() );
			}
		}
	}

	public function test_a_table_keyed_by_another_column_and_the_definitions_that_are_refused(): void {
		$sql = $this->payments->definition()->char( 'fingerprint', 64 )->datetime( 'expires' )->primary( 'fingerprint' )->index( 'expires', array( 'expires' ) )->statement();
		$this->assertStringContainsString( "fingerprint char(64) NOT NULL,\n\texpires datetime NOT NULL,\n\tPRIMARY KEY  (fingerprint),\n\tKEY expires (expires)\n)", $sql );
		foreach ( array(
			'Not a valid name'          => fn() => $this->payments->definition()->string( 'a b', 10 ),
			'declared twice'            => fn() => $this->payments->definition()->id()->bigint( 'id' ),
			'Key k is declared twice'   => fn() => $this->payments->definition()->id()->index( 'k', array( 'id' ) )->unique( 'k', array( 'id' ) ),
			'needs at least one column' => fn() => $this->payments->definition()->id()->index( 'k', array() ),
			'A primary key needs'       => fn() => $this->payments->definition()->id()->primary(),
			'A length goes from 1 to'   => fn() => $this->payments->definition()->string( 'a', 0 ),
			'from 1 to 255'             => fn() => $this->payments->definition()->char( 'a', 256 ),
			'decimal(4,5) is not'       => fn() => $this->payments->definition()->decimal( 'a', 4, 5 ),
		) as $reason => $invalid ) {
			try {
				$invalid();
				$this->fail( "Expected a refusal saying: {$reason}" );
			} catch ( \InvalidArgumentException $refusal ) {
				$this->assertStringContainsString( $reason, $refusal->getMessage() );
			}
		}
		foreach ( array(
			'needs columns and a primary key'                     => fn() => $this->payments->definition()->string( 'a', 10 )->statement(),
			'The primary key of wp_fercea_payments names columns' => fn() => $this->payments->definition()->string( 'a', 10 )->primary( 'b' )->statement(),
			'Key k of wp_fercea_payments names columns'           => fn() => $this->payments->definition()->id()->index( 'k', array( 'id', 'gone' ) )->statement(),
		) as $reason => $incomplete ) {
			try {
				$incomplete();
				$this->fail( "Expected a refusal saying: {$reason}" );
			} catch ( \LogicException $refusal ) {
				$this->assertStringContainsString( $reason, $refusal->getMessage() );
			}
		}
	}

	public function test_a_hydrator_turns_rows_into_entities_and_back(): void {
		$hydrator = new class() implements Hydrator {
			public function hydrate( array $row ): object {
				return new Payment( (string) $row['reference'], (int) $row['amount'] );
			}

			public function extract( object $entity ): array {
				return array( 'reference' => $entity->reference, 'amount' => $entity->amount );
			}
		};
		$this->db->reply( array( array( 'reference' => 'R1', 'amount' => '900' ) ) );
		$payment = $hydrator->hydrate( $this->payments->find( 1 ) ?? array() );
		$this->assertEquals( new Payment( 'R1', 900 ), $payment );
		$this->payments->insert( $hydrator->extract( $payment ) );
		$this->assertSame( array( 'reference' => 'R1', 'amount' => 900 ), $this->db->calls()[1]['data'] );
	}
}

final class Payment {

	public function __construct( public readonly string $reference, public readonly int $amount ) {}
}
