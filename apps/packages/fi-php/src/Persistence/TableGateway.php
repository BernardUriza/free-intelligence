<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * One table. A repository says what it wants (criteria, columns, order, changes) and this writes the SQL.
 * A criterion keyed by column is equality: null is IS NULL, a list is IN. One without a key is a Condition.
 */
final class TableGateway {

	private readonly string $name;

	private readonly CriteriaSql $criteria;

	public function __construct(
		private readonly Connection $connection,
		string $table,
		private readonly string $primaryKey = 'id',
	) {
		CriteriaSql::identifier( $primaryKey );
		$this->name     = CriteriaSql::identifier( $connection->table( CriteriaSql::identifier( $table ) ) );
		$this->criteria = new CriteriaSql( static fn( string $text ): string => $connection->escapeLike( $text ) );
	}

	/** The full table name, prefix included. */
	public function name(): string {
		return $this->name;
	}

	/** Start here to describe the table; statement() gives the CREATE TABLE for SchemaMigrator. */
	public function definition(): TableDefinition {
		return new TableDefinition( $this->name, $this->connection->charsetCollate() );
	}

	/**
	 * Every value of a row is a string or null: the Connection sees to that, whatever the driver hands over.
	 *
	 * @return array<string, string|null>|null
	 */
	public function find( int|string $id ): ?array {
		return $this->findOneBy( array( $this->primaryKey => $id ) );
	}

	/**
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return list<array<string, string|null>>
	 */
	public function findBy( array $criteria = array(), array $orderBy = array(), ?int $limit = null ): array {
		return $this->connection->rows( ...$this->read( null, false, $criteria, $orderBy, $limit ) );
	}

	/**
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return array<string, string|null>|null
	 */
	public function findOneBy( array $criteria, array $orderBy = array() ): ?array {
		return $this->findBy( $criteria, $orderBy, 1 )[0] ?? null;
	}

	/**
	 * Only these columns of each row.
	 *
	 * @param list<string>                $columns
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return list<array<string, string|null>>
	 */
	public function select( array $columns, array $criteria = array(), array $orderBy = array(), ?int $limit = null ): array {
		return $this->connection->rows( ...$this->read( $columns, false, $criteria, $orderBy, $limit ) );
	}

	/**
	 * One column, as a list of its values.
	 *
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return list<string|null>
	 */
	public function pluck( string $column, array $criteria = array(), array $orderBy = array(), ?int $limit = null ): array {
		return $this->connection->column( ...$this->read( array( $column ), false, $criteria, $orderBy, $limit ) );
	}

	/**
	 * The different values one column holds.
	 *
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return list<string|null>
	 */
	public function distinct( string $column, array $criteria = array(), array $orderBy = array() ): array {
		return $this->connection->column( ...$this->read( array( $column ), true, $criteria, $orderBy, null ) );
	}

	/** @param array<int|string, mixed> $criteria Plain criteria and conditions; not notExists(). */
	public function exists( array $criteria ): bool {
		[ $where, $params ] = $this->criteria->where( $criteria, '' );
		$params[]           = 1;
		return null !== $this->connection->value( "SELECT 1 FROM `{$this->name}`{$where} LIMIT %d", $params );
	}

	/**
	 * The largest value of the column among the rows that match; null when none does.
	 *
	 * @param array<int|string, mixed> $criteria Plain criteria and conditions; not notExists().
	 */
	public function max( string $column, array $criteria = array() ): ?string {
		[ $where, $params ] = $this->criteria->where( $criteria, '' );
		return $this->connection->value( 'SELECT MAX(' . CriteriaSql::quote( $column, '' ) . ") FROM `{$this->name}`{$where}", $params );
	}

	/** @param array<string, scalar|null> $row */
	public function insert( array $row ): int {
		return $this->connection->insert( $this->name, self::columns( $row ) );
	}

	/**
	 * Inserts the row; if its primary or unique key is already there, only $updateColumns of that row
	 * change and every other column, the id included, keeps what it had.
	 *
	 * @param array<string, scalar|null> $row
	 * @param list<string>               $updateColumns Columns of $row to overwrite; at least one column stays out, as the key.
	 */
	public function upsert( array $row, array $updateColumns ): int {
		$row     = self::columns( $row );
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
			$sets[] = CriteriaSql::quote( $column, '' ) . ' = ' . self::valueSql( $row[ $column ], $params );
		}
		return $this->connection->execute( "INSERT INTO `{$this->name}` {$into} ON DUPLICATE KEY UPDATE " . implode( ', ', $sets ), $params );
	}

	/**
	 * Deletes the row that holds this primary key and inserts this one: a column left out goes back to its
	 * default. The row must name its primary key; for a table with an auto-increment id prefer upsert().
	 *
	 * @param array<string, scalar|null> $row
	 */
	public function replace( array $row ): int {
		$row = self::columns( $row );
		if ( ! isset( $row[ $this->primaryKey ] ) ) {
			throw new \InvalidArgumentException( "A replace names the row by its primary key {$this->primaryKey}; without it this is an insert()." );
		}
		[ $into, $params ] = self::values( $row );
		return $this->connection->execute( "REPLACE INTO `{$this->name}` {$into}", $params );
	}

	/**
	 * One UPDATE statement: the criteria are checked and the changes written together, so a guard in the
	 * criteria holds under concurrency.
	 *
	 * @param array<string, scalar|Increment|null> $changes
	 * @param array<int|string, mixed>             $criteria Never empty.
	 * @return int Rows changed.
	 */
	public function update( array $changes, array $criteria ): int {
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
				$sets[] = "{$quoted} = " . self::valueSql( $value, $params );
			}
		}
		[ $where, $conditions ] = $this->criteria->where( self::required( $criteria ), '' );
		return $this->connection->execute( "UPDATE `{$this->name}` SET " . implode( ', ', $sets ) . $where, array_merge( $params, $conditions ) );
	}

	/**
	 * @param array<int|string, mixed> $criteria Never empty.
	 * @return int Rows deleted.
	 */
	public function delete( array $criteria ): int {
		[ $where, $params ] = $this->criteria->where( self::required( $criteria ), '' );
		return $this->connection->execute( "DELETE FROM `{$this->name}`{$where}", $params );
	}

	/**
	 * No row of THIS gateway's table matches; it goes in the criteria of a read of any table. Inside,
	 * Condition::outer() ties a row to the one being selected. It cannot hold another notExists().
	 *
	 * @param array<int|string, mixed> $criteria
	 */
	public function notExists( array $criteria ): Condition {
		return Condition::notExists( $this->name, $criteria );
	}

	/**
	 * @param list<string>|null           $columns null selects every column.
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return array{0: string, 1: list<int|float|string>}
	 */
	private function read( ?array $columns, bool $distinct, array $criteria, array $orderBy, ?int $limit ): array {
		$alias = CriteriaSql::isCorrelated( $criteria ) ? CriteriaSql::OUTER : '';
		if ( null === $columns ) {
			$what = '' === $alias ? '*' : "{$alias}.*";
		} elseif ( array() === $columns ) {
			throw new \InvalidArgumentException( 'Name at least one column.' );
		} else {
			$what = implode( ', ', array_map( static fn( string $column ): string => CriteriaSql::quote( $column, $alias ), $columns ) );
		}
		[ $where, $params ] = $this->criteria->where( $criteria, $alias );
		$sql                = 'SELECT ' . ( $distinct ? 'DISTINCT ' : '' ) . "{$what} FROM `{$this->name}`" . ( '' === $alias ? '' : " {$alias}" ) . $where . self::orderBy( $orderBy, $alias );
		if ( null !== $limit ) {
			$sql     .= ' LIMIT %d';
			$params[] = max( 0, $limit );
		}
		return array( $sql, $params );
	}

	/** @param array<string, string> $orderBy */
	private static function orderBy( array $orderBy, string $alias ): string {
		$terms = array();
		foreach ( $orderBy as $column => $direction ) {
			$direction = strtoupper( $direction );
			if ( 'ASC' !== $direction && 'DESC' !== $direction ) {
				throw new \InvalidArgumentException( "Order direction must be ASC or DESC, got {$direction}." );
			}
			$terms[] = CriteriaSql::quote( (string) $column, $alias ) . " {$direction}";
		}
		return array() === $terms ? '' : ' ORDER BY ' . implode( ', ', $terms );
	}

	/**
	 * @param array<string, scalar|null> $row
	 * @return array{0: string, 1: list<int|float|string>} "(columns) VALUES (placeholders)" and its params.
	 */
	private static function values( array $row ): array {
		if ( array() === $row ) {
			throw new \InvalidArgumentException( 'A row needs at least one column.' );
		}
		$params = array();
		$values = array();
		foreach ( $row as $value ) {
			$values[] = self::valueSql( $value, $params );
		}
		$columns = implode( ', ', array_map( static fn( string $column ): string => CriteriaSql::quote( $column, '' ), array_keys( $row ) ) );
		return array( "({$columns}) VALUES (" . implode( ', ', $values ) . ')', $params );
	}

	/** @param list<int|float|string> $params */
	private static function valueSql( mixed $value, array &$params ): string {
		if ( null === $value ) {
			return 'NULL';
		}
		$param    = CriteriaSql::param( $value );
		$params[] = $param;
		return CriteriaSql::placeholder( $param );
	}

	/**
	 * @param array<string, scalar|null> $values
	 * @return array<string, scalar|null>
	 */
	private static function columns( array $values ): array {
		$checked = array();
		foreach ( $values as $column => $value ) {
			$checked[ CriteriaSql::identifier( (string) $column ) ] = is_bool( $value ) ? (int) $value : $value;
		}
		return $checked;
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
