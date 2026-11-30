<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence\Sql;

use FreeIntelligence\Persistence\Condition;

/**
 * Turns criteria into a WHERE clause and its params. SelectSql and WriteSql build on it; a repository never sees it.
 *
 * @internal
 */
final class CriteriaSql {

	// The row being selected and the row of a NOT EXISTS subquery, when a query has to tell them apart.
	public const OUTER = 'o';
	public const INNER = 'i';

	private const IDENTIFIER = '/^[A-Za-z_][A-Za-z0-9_]*$/';

	/** @param \Closure(string): string $escapeLike */
	public function __construct( private readonly \Closure $escapeLike ) {}

	/**
	 * @param array<int|string, mixed> $criteria
	 * @return array{0: string, 1: list<int|float|string>} " WHERE …" (or '' with no criteria) and its params.
	 */
	public function where( array $criteria, string $alias ): array {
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
			if ( $value instanceof Condition ) {
				throw new \InvalidArgumentException( "A Condition names its own column: pass it without the key {$column}." );
			}
			$quoted = self::quote( $column, $alias );
			if ( null === $value ) {
				$clauses[] = "{$quoted} IS NULL";
			} elseif ( is_array( $value ) ) {
				$values    = array_map( array( self::class, 'param' ), array_values( $value ) );
				$clauses[] = array() === $values ? '1 = 0' : "{$quoted} IN (" . implode( ', ', array_map( array( self::class, 'placeholder' ), $values ) ) . ')';
				$params    = array_merge( $params, $values );
			} else {
				$param     = self::param( $value );
				$clauses[] = "{$quoted} = " . self::placeholder( $param );
				$params[]  = $param;
			}
		}
		return array( array() === $clauses ? '' : ' WHERE ' . implode( ' AND ', $clauses ), $params );
	}

	/** @param array<int|string, mixed> $criteria */
	public static function isCorrelated( array $criteria ): bool {
		foreach ( $criteria as $column => $value ) {
			if ( is_int( $column ) && $value instanceof Condition && Condition::NOT_EXISTS === $value->kind ) {
				return true;
			}
		}
		return false;
	}

	public static function quote( string $column, string $alias ): string {
		return ( '' === $alias ? '' : "{$alias}." ) . '`' . self::identifier( $column ) . '`';
	}

	public static function identifier( string $name ): string {
		if ( 1 !== preg_match( self::IDENTIFIER, $name ) ) {
			throw new \InvalidArgumentException( "Not a valid column or table name: {$name}." );
		}
		return $name;
	}

	public static function placeholder( int|float|string $value ): string {
		return match ( true ) {
			is_int( $value ) => '%d',
			is_float( $value ) => '%f',
			default => '%s',
		};
	}

	/** A boolean travels as 1 or 0; anything that is not a scalar has no place in a statement. */
	public static function param( mixed $value ): int|float|string {
		if ( is_bool( $value ) ) {
			return (int) $value;
		}
		if ( is_int( $value ) || is_float( $value ) || is_string( $value ) ) {
			return $value;
		}
		throw new \InvalidArgumentException( 'A value must be a scalar, null or a list of scalars; got ' . get_debug_type( $value ) . '.' );
	}

	/** @param list<int|float|string> $params */
	private function condition( Condition $condition, string $alias, array &$params ): string {
		switch ( $condition->kind ) {
			case Condition::COMPARE:
				$param    = self::param( $condition->value );
				$params[] = $param;
				return self::quote( $condition->column, $alias ) . " {$condition->operator} " . self::placeholder( $param );
			case Condition::NOT_NULL:
				return self::quote( $condition->column, $alias ) . ' IS NOT NULL';
			case Condition::COLUMNS:
				return self::quote( $condition->column, $alias ) . " {$condition->operator} " . self::quote( $condition->other, $alias );
			case Condition::OUTER:
				if ( self::INNER !== $alias ) {
					throw new \LogicException( 'Condition::outer() compares with the row being selected, so it only goes inside the criteria of notExists().' );
				}
				return self::quote( $condition->column, self::INNER ) . " {$condition->operator} " . self::quote( $condition->other, self::OUTER );
			case Condition::CONTAINS:
				$like  = '%' . ( $this->escapeLike )( (string) $condition->value ) . '%';
				$terms = array();
				foreach ( $condition->columns as $column ) {
					$terms[]  = self::quote( $column, $alias ) . ' LIKE %s';
					$params[] = $like;
				}
				return '(' . implode( ' OR ', $terms ) . ')';
			case Condition::NOT_EXISTS:
				if ( self::INNER === $alias ) {
					throw new \LogicException( 'A notExists() inside another notExists() is not supported: the inner rows would have no name of their own.' );
				}
				if ( self::OUTER !== $alias ) {
					throw new \LogicException( 'notExists() goes in the criteria of findBy(), findOneBy(), select(), pluck() or distinct(); exists(), max(), update() and delete() do not take it.' );
				}
				[ $where, $inner ] = $this->where( $condition->criteria, self::INNER );
				$params            = array_merge( $params, $inner );
				return 'NOT EXISTS ( SELECT 1 FROM `' . self::tableName( $condition->table ) . '` ' . self::INNER . "{$where} )";
		}
		throw new \LogicException( "Unknown condition {$condition->kind}." );
	}

	private static function tableName( string $table ): string {
		return self::identifier( $table );
	}
}
