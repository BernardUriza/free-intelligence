<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence;

use FreeIntelligence\Persistence\DuplicateKey;
use FreeIntelligence\Persistence\QueryFailed;
use FreeIntelligence\Persistence\Testing\RecordingConnection;
use PHPUnit\Framework\TestCase;

final class RecordingConnectionTest extends TestCase {

	public function test_with_nothing_queued_reads_find_nothing_and_writes_touch_nothing(): void {
		$db = new RecordingConnection();
		$this->assertNull( $db->row( 'SELECT 1' ) );
		$this->assertSame( array(), $db->rows( 'SELECT 1' ) );
		$this->assertSame( array(), $db->column( 'SELECT 1' ) );
		$this->assertNull( $db->value( 'SELECT 1' ) );
		$this->assertSame( 0, $db->execute( 'DELETE FROM t' ) );
	}

	public function test_a_queued_answer_is_typed_like_a_real_drivers(): void {
		$db = ( new RecordingConnection() )->reply( array( array( 'id' => 7, 'active' => true ) ), array( 3, null ), 12, '2', true, array( 'id' => 9 ) );
		$this->assertSame( array( array( 'id' => '7', 'active' => '1' ) ), $db->rows( 'SELECT * FROM t' ) );
		$this->assertSame( array( '3', null ), $db->column( 'SELECT id FROM t' ) );
		$this->assertSame( '12', $db->value( 'SELECT COUNT(*) FROM t' ) );
		$this->assertSame( 2, $db->execute( 'DELETE FROM t' ) );
		$this->assertSame( 0, $db->execute( 'TRUNCATE t' ) );
		$this->assertSame( array( 'id' => '9' ), $db->row( 'SELECT * FROM t' ) );
		$this->expectException( QueryFailed::class );
		$db->reply( 'not rows' )->rows( 'SELECT * FROM t' );
	}

	public function test_inserts_hand_out_increasing_ids_unless_told_otherwise(): void {
		$db = new RecordingConnection();
		$this->assertSame( 1, $db->insert( 't', array() ) );
		$this->assertSame( 2, $db->insert( 't', array() ) );
		$db->reply( 40 );
		$this->assertSame( 40, $db->insert( 't', array() ) );
		$this->assertSame( 3, $db->insert( 't', array() ) );
	}

	public function test_replies_come_back_in_order_and_throwables_are_thrown(): void {
		$db = ( new RecordingConnection() )->reply( array( 'id' => '1' ), '7' )->reply( new DuplicateKey( 'Duplicate entry' ) );
		$this->assertSame( array( 'id' => '1' ), $db->row( 'SELECT * FROM t WHERE id = %d', array( 1 ) ) );
		$this->assertSame( '7', $db->value( 'SELECT COUNT(*) FROM t' ) );
		$this->expectException( DuplicateKey::class );
		$db->insert( 't', array( 'id' => 1 ) );
	}

	public function test_every_call_is_recorded(): void {
		$db = new RecordingConnection( 'site_' );
		$db->execute( 'DELETE FROM x WHERE a = %s', array( 'b' ) );
		$db->insert( $db->table( 'x' ), array( 'a' => 'b' ) );
		$this->assertSame( array( 'DELETE FROM x WHERE a = %s' ), $db->statements() );
		$this->assertSame( array( 'method' => 'insert', 'table' => 'site_x', 'data' => array( 'a' => 'b' ) ), $db->calls()[1] );
	}

	public function test_like_escaping_and_charset(): void {
		$db = new RecordingConnection( 'wp_', 'DEFAULT CHARSET=latin1' );
		$this->assertSame( 'a\\%b\\_c\\\\', $db->escapeLike( 'a%b_c\\' ) );
		$this->assertSame( 'DEFAULT CHARSET=latin1', $db->charsetCollate() );
	}
}
