<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * One table, its plain lookups and writes. A repository holds one and writes its special SQL by hand,
 * with {table} standing for the prefixed name. Criteria are equality: null is IS NULL, a list is IN.
 */
final class TableGateway {

	private const IDENTIFIER = '/^[A-Za-z_][A-Za-z0-9_]*$/';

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

	public function connection(): Connection {
		return $this->connection;
	}

	/** @return array<string, string|null>|null */
	public function find( int|string $id ): ?array {
		return $this->findOneBy( array( $this->primaryKey => $id ) );
	}

	/**
	 * @param array<string, scalar|null|list<scalar>> $criteria
	 * @param array<string, 'ASC'|'DESC'>             $orderBy
	 * @return list<array<string, string|null>>
	 */
	public function findBy( array $criteria = array(), array $orderBy = array(), ?int $limit = null ): array {
		[ $where, $params ] = self::where( $criteria );
		$sql                = "SELECT * FROM `{$this->name}`" . $where . self::orderBy( $orderBy );
		if ( null !== $limit ) {
			$sql     .= ' LIMIT %d';
			$params[] = max( 0, $limit );
		}
		return $this->connection->rows( $sql, $params );
	}

	/**
	 * @param array<string, scalar|null|list<scalar>> $criteria
	 * @param array<string, 'ASC'|'DESC'>             $orderBy
	 * @return array<string, string|null>|null
	 */
	public function findOneBy( array $criteria, array $orderBy = array() ): ?array {
		return $this->findBy( $criteria, $orderBy, 1 )[0] ?? null;
	}

	/** @param array<string, scalar|null> $row */
	public function insert( array $row ): int {
		return $this->connection->insert( $this->name, self::columns( $row ) );
	}

	/**
	 * @param array<string, scalar|null> $changes
	 * @param array<string, scalar|null> $criteria Equality only; write the SQL by hand for anything else.
	 */
	public function update( array $changes, array $criteria ): int {
		return $this->connection->update( $this->name, self::columns( $changes ), self::criteria( $criteria ) );
	}

	/** @param array<string, scalar|null> $criteria Equality only, and never empty. */
	public function delete( array $criteria ): int {
		return $this->connection->delete( $this->name, self::criteria( $criteria ) );
	}

	/**
	 * @param list<scalar> $params
	 * @return array<string, string|null>|null
	 */
	public function row( string $sql, array $params = array() ): ?array {
		return $this->connection->row( $this->expand( $sql ), $params );
	}

	/**
	 * @param list<scalar> $params
	 * @return list<array<string, string|null>>
	 */
	public function rows( string $sql, array $params = array() ): array {
		return $this->connection->rows( $this->expand( $sql ), $params );
	}

	/**
	 * @param list<scalar> $params
	 * @return list<string|null>
	 */
	public function column( string $sql, array $params = array() ): array {
		return $this->connection->column( $this->expand( $sql ), $params );
	}

	/** @param list<scalar> $params */
	public function value( string $sql, array $params = array() ): ?string {
		return $this->connection->value( $this->expand( $sql ), $params );
	}

	/** @param list<scalar> $params */
	public function execute( string $sql, array $params = array() ): int {
		return $this->connection->execute( $this->expand( $sql ), $params );
	}

	/** @param list<scalar> $values Not empty; one placeholder per value, by type, for an IN (...) list in hand-written SQL. */
	public static function placeholders( array $values ): string {
		if ( array() === $values ) {
			throw new \InvalidArgumentException( 'An IN list needs at least one value.' );
		}
		return implode( ', ', array_map( array( self::class, 'placeholder' ), $values ) );
	}

	private function expand( string $sql ): string {
		return str_replace( '{table}', "`{$this->name}`", $sql );
	}

	/**
	 * @param array<string, scalar|null|list<scalar>> $criteria
	 * @return array{0: string, 1: list<scalar>}
	 */
	private static function where( array $criteria ): array {
		$clauses = array();
		$params  = array();
		foreach ( $criteria as $column => $value ) {
			$quoted = '`' . self::identifier( (string) $column ) . '`';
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

	/** @param array<string, string> $orderBy */
	private static function orderBy( array $orderBy ): string {
		$terms = array();
		foreach ( $orderBy as $column => $direction ) {
			$direction = strtoupper( $direction );
			if ( 'ASC' !== $direction && 'DESC' !== $direction ) {
				throw new \InvalidArgumentException( "Order direction must be ASC or DESC, got {$direction}." );
			}
			$terms[] = '`' . self::identifier( (string) $column ) . "` {$direction}";
		}
		return array() === $terms ? '' : ' ORDER BY ' . implode( ', ', $terms );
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
	 * @param array<string, scalar|null> $criteria
	 * @return array<string, scalar|null>
	 */
	private static function criteria( array $criteria ): array {
		if ( array() === $criteria ) {
			throw new \InvalidArgumentException( 'Refusing to write every row of the table: pass at least one criterion.' );
		}
		return self::columns( $criteria );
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

	private static function identifier( string $name ): string {
		if ( 1 !== preg_match( self::IDENTIFIER, $name ) ) {
			throw new \InvalidArgumentException( "Not a valid column or table name: {$name}." );
		}
		return $name;
	}
}
