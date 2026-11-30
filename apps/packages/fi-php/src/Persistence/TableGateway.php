<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * One table. A repository says what it wants (criteria, columns, order, changes) and this writes the SQL.
 * A criterion keyed by column is equality: null is IS NULL, a list is IN. One without a key is a Condition.
 */
final class TableGateway {

	private const IDENTIFIER = '/^[A-Za-z_][A-Za-z0-9_]*$/';

	// The row being selected and the row of a NOT EXISTS subquery, when a query needs to tell them apart.
	private const OUTER = 'o';
	private const INNER = 'i';

	private readonly string $name;

	public function __construct(
		private readonly Connection $connection,
		string $table,
		private readonly string $primaryKey = 'id',
	) {
		self::identifier( $primaryKey );
		$this->name = $connection->table( self::identifier( $table ) );
	}

	/** The full table name, prefix included. */
	public function name(): string {
		return $this->name;
	}

	/** Start here to describe the table; statement() gives the CREATE TABLE for SchemaMigrator. */
	public function definition(): TableDefinition {
		return new TableDefinition( $this->name, $this->connection->charsetCollate() );
	}

	/** @return array<string, string|null>|null */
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

	/** @param array<int|string, mixed> $criteria */
	public function exists( array $criteria ): bool {
		[ $where, $params ] = $this->where( $criteria, '' );
		$params[]           = 1;
		return null !== $this->connection->value( "SELECT 1 FROM `{$this->name}`{$where} LIMIT %d", $params );
	}

	/**
	 * The largest value of the column among the rows that match; null when none does.
	 *
	 * @param array<int|string, mixed> $criteria
	 */
	public function max( string $column, array $criteria = array() ): ?string {
		[ $where, $params ] = $this->where( $criteria, '' );
		return $this->connection->value( 'SELECT MAX(' . self::quote( $column, '' ) . ") FROM `{$this->name}`{$where}", $params );
	}

	/** @param array<string, scalar|null> $row */
	public function insert( array $row ): int {
		return $this->connection->insert( $this->name, self::columns( $row ) );
	}

	/**
	 * Inserts the row, or changes these columns of the one that already holds its primary or unique key.
	 *
	 * @param array<string, scalar|null> $row
	 * @param list<string>               $updateColumns Columns of $row to overwrite when the key exists.
	 */
	public function upsert( array $row, array $updateColumns ): int {
		$row = self::columns( $row );
		if ( array() === $updateColumns ) {
			throw new \InvalidArgumentException( 'An upsert names the columns it overwrites.' );
		}
		[ $into, $params ] = self::values( $row );
		$sets              = array();
		foreach ( $updateColumns as $column ) {
			if ( ! array_key_exists( $column, $row ) ) {
				throw new \InvalidArgumentException( "Column {$column} is not in the row." );
			}
			$sets[] = self::quote( $column, '' ) . ' = ' . self::valueSql( $row[ $column ], $params );
		}
		return $this->connection->execute( "INSERT INTO `{$this->name}` {$into} ON DUPLICATE KEY UPDATE " . implode( ', ', $sets ), $params );
	}

	/**
	 * Writes the row over the one that holds its primary or unique key; a column left out goes to its default.
	 *
	 * @param array<string, scalar|null> $row
	 */
	public function replace( array $row ): int {
		[ $into, $params ] = self::values( self::columns( $row ) );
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
			$quoted = self::quote( (string) $column, '' );
			if ( $value instanceof Increment ) {
				$sets[]   = "{$quoted} = {$quoted} + %d";
				$params[] = $value->by;
			} else {
				$sets[] = "{$quoted} = " . self::valueSql( $value, $params );
			}
		}
		[ $where, $conditions ] = $this->where( self::required( $criteria ), '' );
		return $this->connection->execute( "UPDATE `{$this->name}` SET " . implode( ', ', $sets ) . $where, array_merge( $params, $conditions ) );
	}

	/**
	 * @param array<int|string, mixed> $criteria Never empty.
	 * @return int Rows deleted.
	 */
	public function delete( array $criteria ): int {
		[ $where, $params ] = $this->where( self::required( $criteria ), '' );
		return $this->connection->execute( "DELETE FROM `{$this->name}`{$where}", $params );
	}

	/**
	 * No row of this table matches. Inside, Condition::outer() ties a row to the one being selected.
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
	 * @return array{0: string, 1: list<scalar>}
	 */
	private function read( ?array $columns, bool $distinct, array $criteria, array $orderBy, ?int $limit ): array {
		$alias = self::isCorrelated( $criteria ) ? self::OUTER : '';
		if ( null === $columns ) {
			$what = '' === $alias ? '*' : "{$alias}.*";
		} elseif ( array() === $columns ) {
			throw new \InvalidArgumentException( 'Name at least one column.' );
		} else {
			$what = implode( ', ', array_map( static fn( string $column ): string => self::quote( $column, $alias ), $columns ) );
		}
		[ $where, $params ] = $this->where( $criteria, $alias );
		$sql                = 'SELECT ' . ( $distinct ? 'DISTINCT ' : '' ) . "{$what} FROM `{$this->name}`" . ( '' === $alias ? '' : " {$alias}" ) . $where . self::orderBy( $orderBy, $alias );
		if ( null !== $limit ) {
			$sql     .= ' LIMIT %d';
			$params[] = max( 0, $limit );
		}
		return array( $sql, $params );
	}

	/**
	 * @param array<int|string, mixed> $criteria
	 * @return array{0: string, 1: list<scalar>}
	 */
	private function where( array $criteria, string $alias ): array {
		$clauses = array();
		$params  = array();
		foreach ( $criteria as $column => $value ) {
			if ( is_int( $column ) ) {
				if ( ! $value instanceof Condition ) {
					throw new \InvalidArgumentException( 'A criterion without a column name must be a Condition.' );
				}
				$clauses[] = $this->condition( $value, $alias, $params );
				continue;
			}
			$quoted = self::quote( $column, $alias );
			if ( null === $value ) {
				$clauses[] = "{$quoted} IS NULL";
			} elseif ( is_array( $value ) ) {
				$values    = array_values( array_map( array( self::class, 'param' ), $value ) );
				$clauses[] = array() === $values ? '1 = 0' : "{$quoted} IN (" . self::placeholders( $values ) . ')';
				$params    = array_merge( $params, $values );
			} else {
				$clauses[] = "{$quoted} = " . self::placeholder( $value );
				$params[]  = self::param( $value );
			}
		}
		return array( array() === $clauses ? '' : ' WHERE ' . implode( ' AND ', $clauses ), $params );
	}

	/** @param list<scalar> $params */
	private function condition( Condition $condition, string $alias, array &$params ): string {
		switch ( $condition->kind ) {
			case Condition::COMPARE:
				$params[] = self::param( $condition->value );
				return self::quote( $condition->column, $alias ) . " {$condition->operator} " . self::placeholder( $condition->value );
			case Condition::NOT_NULL:
				return self::quote( $condition->column, $alias ) . ' IS NOT NULL';
			case Condition::COLUMNS:
				return self::quote( $condition->column, $alias ) . " {$condition->operator} " . self::quote( (string) $condition->value, $alias );
			case Condition::OUTER:
				if ( self::INNER !== $alias ) {
					throw new \LogicException( 'Condition::outer() only makes sense inside notExists().' );
				}
				return self::quote( $condition->column, self::INNER ) . " {$condition->operator} " . self::quote( (string) $condition->value, self::OUTER );
			case Condition::CONTAINS:
				$like  = '%' . $this->connection->escapeLike( (string) $condition->value['text'] ) . '%';
				$terms = array();
				foreach ( $condition->value['columns'] as $column ) {
					$terms[]  = self::quote( (string) $column, $alias ) . ' LIKE %s';
					$params[] = $like;
				}
				return '(' . implode( ' OR ', $terms ) . ')';
			case Condition::NOT_EXISTS:
				if ( self::OUTER !== $alias ) {
					throw new \LogicException( 'notExists() belongs to the criteria of a read.' );
				}
				[ $where, $inner ] = $this->where( $condition->value['criteria'], self::INNER );
				$params            = array_merge( $params, $inner );
				return "NOT EXISTS ( SELECT 1 FROM `{$condition->value['table']}` " . self::INNER . "{$where} )";
		}
		throw new \LogicException( "Unknown condition {$condition->kind}." );
	}

	/** @param array<int|string, mixed> $criteria */
	private static function isCorrelated( array $criteria ): bool {
		foreach ( $criteria as $column => $value ) {
			if ( is_int( $column ) && $value instanceof Condition && Condition::NOT_EXISTS === $value->kind ) {
				return true;
			}
		}
		return false;
	}

	/** @param array<string, string> $orderBy */
	private static function orderBy( array $orderBy, string $alias ): string {
		$terms = array();
		foreach ( $orderBy as $column => $direction ) {
			$direction = strtoupper( $direction );
			if ( 'ASC' !== $direction && 'DESC' !== $direction ) {
				throw new \InvalidArgumentException( "Order direction must be ASC or DESC, got {$direction}." );
			}
			$terms[] = self::quote( (string) $column, $alias ) . " {$direction}";
		}
		return array() === $terms ? '' : ' ORDER BY ' . implode( ', ', $terms );
	}

	/**
	 * @param array<string, scalar|null> $row
	 * @return array{0: string, 1: list<scalar>} "(columns) VALUES (placeholders)" and its params.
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
		$columns = implode( ', ', array_map( static fn( string $column ): string => self::quote( $column, '' ), array_keys( $row ) ) );
		return array( "({$columns}) VALUES (" . implode( ', ', $values ) . ')', $params );
	}

	/** @param list<scalar> $params */
	private static function valueSql( mixed $value, array &$params ): string {
		if ( null === $value ) {
			return 'NULL';
		}
		$params[] = self::param( $value );
		return self::placeholder( $value );
	}

	/**
	 * @param array<string, scalar|null> $values
	 * @return array<string, scalar|null>
	 */
	private static function columns( array $values ): array {
		$checked = array();
		foreach ( $values as $column => $value ) {
			$checked[ self::identifier( (string) $column ) ] = is_bool( $value ) ? (int) $value : $value;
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

	/** @param list<scalar> $values */
	private static function placeholders( array $values ): string {
		return implode( ', ', array_map( array( self::class, 'placeholder' ), $values ) );
	}

	private static function placeholder( mixed $value ): string {
		return match ( true ) {
			is_int( $value ), is_bool( $value ) => '%d',
			is_float( $value ) => '%f',
			default => '%s',
		};
	}

	private static function param( mixed $value ): int|float|string {
		if ( ! is_scalar( $value ) ) {
			throw new \InvalidArgumentException( 'A criterion value must be a scalar, null or a list of scalars.' );
		}
		return is_bool( $value ) ? (int) $value : $value;
	}

	private static function quote( string $column, string $alias ): string {
		return ( '' === $alias ? '' : "{$alias}." ) . '`' . self::identifier( $column ) . '`';
	}

	private static function identifier( string $name ): string {
		if ( 1 !== preg_match( self::IDENTIFIER, $name ) ) {
			throw new \InvalidArgumentException( "Not a valid column or table name: {$name}." );
		}
		return $name;
	}
}
