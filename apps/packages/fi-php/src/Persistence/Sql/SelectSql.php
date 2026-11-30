<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence\Sql;

/**
 * The statements that read one table. Each method answers the SQL and its params; nothing is sent.
 *
 * @internal
 */
final class SelectSql {

	/** @param string $table Full name, already checked as an identifier. */
	public function __construct( private readonly string $table, private readonly CriteriaSql $criteria ) {}

	/**
	 * @param list<string>|null        $columns  null selects every column.
	 * @param array<int|string, mixed> $criteria Plain criteria, conditions and notExists().
	 * @param array<string, string>    $orderBy  Column to ASC or DESC.
	 * @return array{0: string, 1: list<int|float|string>}
	 */
	public function rows( ?array $columns, bool $distinct, array $criteria, array $orderBy, ?int $limit ): array {
		$alias = CriteriaSql::isCorrelated( $criteria ) ? CriteriaSql::OUTER : '';
		if ( null === $columns ) {
			$what = '' === $alias ? '*' : "{$alias}.*";
		} elseif ( array() === $columns ) {
			throw new \InvalidArgumentException( 'Name at least one column.' );
		} else {
			$what = implode( ', ', array_map( static fn( string $column ): string => CriteriaSql::quote( $column, $alias ), $columns ) );
		}
		[ $where, $params ] = $this->criteria->where( $criteria, $alias );
		$sql                = 'SELECT ' . ( $distinct ? 'DISTINCT ' : '' ) . "{$what} FROM `{$this->table}`" . ( '' === $alias ? '' : " {$alias}" ) . $where . self::orderBy( $orderBy, $alias );
		if ( null !== $limit ) {
			$sql     .= ' LIMIT %d';
			$params[] = max( 0, $limit );
		}
		return array( $sql, $params );
	}

	/**
	 * @param array<int|string, mixed> $criteria
	 * @return array{0: string, 1: list<int|float|string>}
	 */
	public function exists( array $criteria ): array {
		[ $where, $params ] = $this->criteria->where( $criteria, '' );
		$params[]           = 1;
		return array( "SELECT 1 FROM `{$this->table}`{$where} LIMIT %d", $params );
	}

	/**
	 * @param array<int|string, mixed> $criteria
	 * @return array{0: string, 1: list<int|float|string>}
	 */
	public function max( string $column, array $criteria ): array {
		[ $where, $params ] = $this->criteria->where( $criteria, '' );
		return array( 'SELECT MAX(' . CriteriaSql::quote( $column, '' ) . ") FROM `{$this->table}`{$where}", $params );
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
}
