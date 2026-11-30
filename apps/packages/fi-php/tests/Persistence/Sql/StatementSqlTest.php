<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence\Sql;

use FreeIntelligence\Persistence\Condition;
use FreeIntelligence\Persistence\Increment;
use FreeIntelligence\Persistence\Sql\CriteriaSql;
use FreeIntelligence\Persistence\Sql\SelectSql;
use FreeIntelligence\Persistence\Sql\WriteSql;
use PHPUnit\Framework\TestCase;

/** The statement writers answer SQL and params with no connection at all. */
final class StatementSqlTest extends TestCase {

	private static function criteria(): CriteriaSql {
		return new CriteriaSql( static fn( string $text ): string => addcslashes( $text, '_%\\' ) );
	}

	public function test_a_read_is_built_without_a_connection(): void {
		$select = new SelectSql( 'wp_t', self::criteria() );
		$this->assertSame(
			array( 'SELECT DISTINCT `email` FROM `wp_t` WHERE `status` = %s AND `total` >= %d ORDER BY `email` DESC LIMIT %d', array( 'paid', 10, 5 ) ),
			$select->rows( array( 'email' ), true, array( 'status' => 'paid', Condition::gte( 'total', 10 ) ), array( 'email' => 'desc' ), 5 )
		);
		$this->assertSame( array( 'SELECT 1 FROM `wp_t` WHERE `id` = %d LIMIT %d', array( 7, 1 ) ), $select->exists( array( 'id' => 7 ) ) );
		$this->assertSame( array( 'SELECT MAX(`end`) FROM `wp_t`', array() ), $select->max( 'end', array() ) );
	}

	public function test_a_correlated_read_names_both_rows(): void {
		$select = new SelectSql( 'wp_a', self::criteria() );
		[ $sql ] = $select->rows( null, false, array( Condition::notExists( 'wp_b', array( Condition::outer( 'a_id', '=', 'id' ) ) ) ), array(), null );
		$this->assertSame( 'SELECT o.* FROM `wp_a` o WHERE NOT EXISTS ( SELECT 1 FROM `wp_b` i WHERE i.`a_id` = o.`id` )', $sql );
	}

	public function test_a_write_is_built_without_a_connection(): void {
		$write = new WriteSql( 'wp_t', self::criteria() );
		$this->assertSame(
			array( 'UPDATE `wp_t` SET `used` = `used` + %d, `note` = NULL, `active` = %d WHERE `id` = %d', array( 2, 0, 7 ) ),
			$write->update( array( 'used' => new Increment( 2 ), 'note' => null, 'active' => false ), array( 'id' => 7 ) )
		);
		$this->assertSame(
			array( 'INSERT INTO `wp_t` (`k`, `v`) VALUES (%s, %d) ON DUPLICATE KEY UPDATE `v` = %d', array( 'a', 1, 1 ) ),
			$write->upsert( array( 'k' => 'a', 'v' => 1 ), array( 'v', 'v' ) )
		);
		$this->assertSame( array( 'REPLACE INTO `wp_t` (`k`, `v`) VALUES (%s, NULL)', array( 'a' ) ), $write->replace( array( 'k' => 'a', 'v' => null ), 'k' ) );
		$this->assertSame( array( 'DELETE FROM `wp_t` WHERE `expires` < %s', array( '2026-12-01' ) ), $write->delete( array( Condition::lt( 'expires', '2026-12-01' ) ) ) );
		$this->assertSame( array( 'active' => 1, 'name' => 'Ana' ), WriteSql::row( array( 'active' => true, 'name' => 'Ana' ) ) );
	}

	public function test_a_write_refuses_what_would_touch_every_row_or_do_something_else(): void {
		$write = new WriteSql( 'wp_t', self::criteria() );
		foreach ( array(
			'at least one criterion'    => fn() => $write->delete( array() ),
			'at least one change'       => fn() => $write->update( array(), array( 'id' => 1 ) ),
			'without it this is an insert' => fn() => $write->replace( array( 'v' => 1 ), 'k' ),
			'leaves none to be the key' => fn() => $write->upsert( array( 'k' => 'a' ), array( 'k' ) ),
			'Not a valid column'        => fn() => WriteSql::row( array( 'a; DROP' => 1 ) ),
		) as $reason => $call ) {
			try {
				$call();
				$this->fail( "Expected a refusal saying: {$reason}" );
			} catch ( \InvalidArgumentException $refusal ) {
				$this->assertStringContainsString( $reason, $refusal->getMessage() );
			}
		}
	}
}
