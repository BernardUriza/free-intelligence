<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence;

use FreeIntelligence\Persistence\Hydrator;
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

	public function test_writes_go_to_the_prefixed_table(): void {
		$this->assertSame( 1, $this->payments->insert( array( 'reference' => 'R1', 'first_visit' => false ) ) );
		$this->db->reply( 1, 1 );
		$this->assertSame( 1, $this->payments->update( array( 'membership_id' => 7 ), array( 'reference' => 'R1' ) ) );
		$this->assertSame( 1, $this->payments->delete( array( 'reference' => 'R1' ) ) );
		$this->assertSame(
			array(
				array( 'method' => 'insert', 'table' => 'wp_fercea_payments', 'data' => array( 'reference' => 'R1', 'first_visit' => 0 ) ),
				array( 'method' => 'update', 'table' => 'wp_fercea_payments', 'data' => array( 'membership_id' => 7 ), 'where' => array( 'reference' => 'R1' ) ),
				array( 'method' => 'delete', 'table' => 'wp_fercea_payments', 'where' => array( 'reference' => 'R1' ) ),
			),
			$this->db->calls()
		);
	}

	public function test_an_update_without_criteria_is_refused(): void {
		$this->expectException( \InvalidArgumentException::class );
		$this->payments->update( array( 'status' => 'pending' ), array() );
	}

	public function test_a_delete_without_criteria_is_refused(): void {
		$this->expectException( \InvalidArgumentException::class );
		$this->payments->delete( array() );
	}

	public function test_hand_written_sql_names_the_table_with_a_token(): void {
		$this->db->reply( 1 );
		$claimed = 1 === $this->payments->execute(
			'UPDATE {table} SET status = %s, external_payment = %s WHERE reference = %s AND status <> %s',
			array( 'approved', 'mp-1', 'R1', 'approved' )
		);
		$this->assertTrue( $claimed );
		$this->assertSame( 'UPDATE `wp_fercea_payments` SET status = %s, external_payment = %s WHERE reference = %s AND status <> %s', $this->db->statements()[0] );
	}

	public function test_the_other_raw_reads_expand_the_token(): void {
		$this->payments->row( 'SELECT * FROM {table} WHERE id = %d', array( 1 ) );
		$this->payments->rows( 'SELECT * FROM {table}' );
		$this->payments->column( 'SELECT id FROM {table}' );
		$this->payments->value( 'SELECT MAX(end) FROM {table}' );
		foreach ( $this->db->statements() as $sql ) {
			$this->assertStringContainsString( '`wp_fercea_payments`', $sql );
		}
		$this->assertSame( array( 'row', 'rows', 'column', 'value' ), array_column( $this->db->calls(), 'method' ) );
	}

	public function test_placeholders_for_an_in_list(): void {
		$this->assertSame( '%d, %d, %s', TableGateway::placeholders( array( 3, 4, 'x' ) ) );
		$this->expectException( \InvalidArgumentException::class );
		TableGateway::placeholders( array() );
	}

	public function test_the_gateway_exposes_its_name_and_connection(): void {
		$this->assertSame( 'wp_fercea_payments', $this->payments->name() );
		$this->assertSame( $this->db, $this->payments->connection() );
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
