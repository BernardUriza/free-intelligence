<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * A criterion that is not plain equality. It goes in a criteria array without a key, next to the keyed ones:
 * array( 'status' => 'confirmed', Condition::gt( 'start', $now ) ).
 */
final class Condition {

	public const COMPARE    = 'compare';
	public const NOT_NULL   = 'not-null';
	public const COLUMNS    = 'columns';
	public const OUTER      = 'outer';
	public const CONTAINS   = 'contains';
	public const NOT_EXISTS = 'not-exists';

	private const OPERATORS = array( '=', '<>', '<', '<=', '>', '>=' );

	/**
	 * @param list<string>             $columns  The columns a search looks in.
	 * @param array<int|string, mixed> $criteria The criteria of a NOT EXISTS subquery.
	 */
	private function __construct(
		public readonly string $kind,
		public readonly string $column = '',
		public readonly string $operator = '',
		public readonly int|float|string|bool $value = '',
		public readonly string $other = '',
		public readonly array $columns = array(),
		public readonly string $table = '',
		public readonly array $criteria = array(),
	) {}

	public static function gt( string $column, int|float|string|bool $value ): self {
		return new self( self::COMPARE, $column, '>', $value );
	}

	public static function gte( string $column, int|float|string|bool $value ): self {
		return new self( self::COMPARE, $column, '>=', $value );
	}

	public static function lt( string $column, int|float|string|bool $value ): self {
		return new self( self::COMPARE, $column, '<', $value );
	}

	public static function lte( string $column, int|float|string|bool $value ): self {
		return new self( self::COMPARE, $column, '<=', $value );
	}

	public static function ne( string $column, int|float|string|bool $value ): self {
		return new self( self::COMPARE, $column, '<>', $value );
	}

	public static function notNull( string $column ): self {
		return new self( self::NOT_NULL, $column );
	}

	/** One column against another of the same row: Condition::columns( 'used', '<', 'included' ). */
	public static function columns( string $left, string $operator, string $right ): self {
		return new self( self::COLUMNS, $left, self::operator( $operator ), other: $right );
	}

	/** Inside notExists() only: a column of the inner row against a column of the row being selected. */
	public static function outer( string $inner, string $operator, string $outer ): self {
		return new self( self::OUTER, $inner, self::operator( $operator ), other: $outer );
	}

	/**
	 * The text appears somewhere in at least one of the columns. Its % and _ match themselves.
	 *
	 * @param array<int|string, string> $columns
	 */
	public static function contains( array $columns, string $text ): self {
		if ( array() === $columns ) {
			throw new \InvalidArgumentException( 'A search needs at least one column.' );
		}
		return new self( self::CONTAINS, value: $text, columns: array_values( $columns ) );
	}

	/**
	 * Built by TableGateway::notExists(), which knows the table's name.
	 *
	 * @internal
	 * @param array<int|string, mixed> $criteria
	 */
	public static function notExists( string $table, array $criteria ): self {
		return new self( self::NOT_EXISTS, table: $table, criteria: $criteria );
	}

	private static function operator( string $operator ): string {
		if ( ! in_array( $operator, self::OPERATORS, true ) ) {
			throw new \InvalidArgumentException( "Unknown comparison {$operator}; use one of " . implode( ' ', self::OPERATORS ) . '.' );
		}
		return $operator;
	}
}
