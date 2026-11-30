<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence\Sql;

use FreeIntelligence\Persistence\Increment;

/**
 * The statements that write one table, each refusing the call that would quietly do something else.
 * Each method answers the SQL and its params; nothing is sent.
 *
 * @internal
 */
final class WriteSql {

	/** @param string $table Full name, already checked as an identifier. */
	public function __construct( private readonly string $table, private readonly CriteriaSql $criteria ) {}

	/**
	 * A row as the driver takes it: column names checked, booleans as 1 or 0.
	 *
	 * @param array<string, scalar|null> $row
	 * @return array<string, int|float|string|null>
	 */
	public static function row( array $row ): array {
		$checked = array();
		foreach ( $row as $column => $value ) {
			$checked[ CriteriaSql::identifier( (string) $column ) ] = is_bool( $value ) ? (int) $value : $value;
		}
		return $checked;
	}

	/**
	 * @param array<string, scalar|null> $row
	 * @param list<string>               $updateColumns
	 * @return array{0: string, 1: list<int|float|string>}
	 */
	public function upsert( array $row, array $updateColumns ): array {
		$row     = self::row( $row );
		$updates = array_values( array_unique( $updateColumns ) );
		if ( array() === $updates ) {
			throw new \InvalidArgumentException( 'An upsert names the columns it overwrites; to overwrite the whole row use replace().' );
		}
		$unknown = array_diff( $updates, array_keys( $row ) );
		if ( array() !== $unknown ) {
			throw new \InvalidArgumentException( 'An upsert can only overwrite columns of its row; not in it: ' . implode( ', ', $unknown ) . '.' );
		}
		if ( count( $updates ) === count( $row ) ) {
			throw new \InvalidArgumentException( 'An upsert that overwrites every column leaves none to be the key; leave the key column out of the list.' );
		}
		[ $into, $params ] = self::values( $row );
		$sets              = array();
		foreach ( $updates as $column ) {
			$sets[] = CriteriaSql::quote( $column, '' ) . ' = ' . self::value( $row[ $column ], $params );
		}
		return array( "INSERT INTO `{$this->table}` {$into} ON DUPLICATE KEY UPDATE " . implode( ', ', $sets ), $params );
	}

	/**
	 * @param array<string, scalar|null> $row
	 * @return array{0: string, 1: list<int|float|string>}
	 */
	public function replace( array $row, string $primaryKey ): array {
		$row = self::row( $row );
		if ( ! isset( $row[ $primaryKey ] ) ) {
			throw new \InvalidArgumentException( "A replace names the row by its primary key {$primaryKey}; without it this is an insert()." );
		}
		[ $into, $params ] = self::values( $row );
		return array( "REPLACE INTO `{$this->table}` {$into}", $params );
	}

	/**
	 * @param array<string, scalar|Increment|null> $changes
	 * @param array<int|string, mixed>             $criteria
	 * @return array{0: string, 1: list<int|float|string>}
	 */
	public function update( array $changes, array $criteria ): array {
		if ( array() === $changes ) {
			throw new \InvalidArgumentException( 'An update needs at least one change.' );
		}
		$sets   = array();
		$params = array();
		foreach ( $changes as $column => $value ) {
			$quoted = CriteriaSql::quote( (string) $column, '' );
			if ( $value instanceof Increment ) {
				$sets[]   = "{$quoted} = {$quoted} + %d";
				$params[] = $value->by;
			} else {
				$sets[] = "{$quoted} = " . self::value( $value, $params );
			}
		}
		[ $where, $conditions ] = $this->criteria->where( self::required( $criteria ), '' );
		return array( "UPDATE `{$this->table}` SET " . implode( ', ', $sets ) . $where, array_merge( $params, $conditions ) );
	}

	/**
	 * @param array<int|string, mixed> $criteria
	 * @return array{0: string, 1: list<int|float|string>}
	 */
	public function delete( array $criteria ): array {
		[ $where, $params ] = $this->criteria->where( self::required( $criteria ), '' );
		return array( "DELETE FROM `{$this->table}`{$where}", $params );
	}

	/**
	 * @param array<string, int|float|string|null> $row
	 * @return array{0: string, 1: list<int|float|string>} "(columns) VALUES (placeholders)" and its params.
	 */
	private static function values( array $row ): array {
		if ( array() === $row ) {
			throw new \InvalidArgumentException( 'A row needs at least one column.' );
		}
		$params = array();
		$values = array();
		foreach ( $row as $value ) {
			$values[] = self::value( $value, $params );
		}
		$columns = implode( ', ', array_map( static fn( string $column ): string => CriteriaSql::quote( $column, '' ), array_keys( $row ) ) );
		return array( "({$columns}) VALUES (" . implode( ', ', $values ) . ')', $params );
	}

	/** @param list<int|float|string> $params */
	private static function value( mixed $value, array &$params ): string {
		if ( null === $value ) {
			return 'NULL';
		}
		$param    = CriteriaSql::param( $value );
		$params[] = $param;
		return CriteriaSql::placeholder( $param );
	}

	/**
	 * @param array<int|string, mixed> $criteria
	 * @return array<int|string, mixed>
	 */
	private static function required( array $criteria ): array {
		if ( array() === $criteria ) {
			throw new \InvalidArgumentException( 'Refusing to write every row of the table: pass at least one criterion.' );
		}
		return $criteria;
	}
}
