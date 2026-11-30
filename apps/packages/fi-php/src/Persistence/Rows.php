<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * What a driver answers, turned into what Connection promises: rows of strings and nulls. A driver may hand
 * numbers over as integers or floats (SQLite does); a repository must not have to know which one it got.
 *
 * @internal
 */
final class Rows {

	/** @return list<array<string, string|null>> */
	public static function rows( mixed $answer ): array {
		if ( null === $answer || false === $answer ) {
			return array();
		}
		if ( ! is_array( $answer ) ) {
			throw new QueryFailed( 'The driver answered rows that are not an array: ' . get_debug_type( $answer ) . '.' );
		}
		return array_values( array_map( array( self::class, 'one' ), $answer ) );
	}

	/** @return array<string, string|null>|null */
	public static function row( mixed $answer ): ?array {
		return null === $answer || false === $answer ? null : self::one( $answer );
	}

	/** @return list<string|null> */
	public static function column( mixed $answer ): array {
		if ( null === $answer || false === $answer ) {
			return array();
		}
		if ( ! is_array( $answer ) ) {
			throw new QueryFailed( 'The driver answered a column that is not an array: ' . get_debug_type( $answer ) . '.' );
		}
		return array_values( array_map( array( self::class, 'value' ), $answer ) );
	}

	public static function value( mixed $answer ): ?string {
		if ( null === $answer ) {
			return null;
		}
		if ( is_bool( $answer ) ) {
			return $answer ? '1' : '0';
		}
		if ( is_int( $answer ) || is_float( $answer ) || is_string( $answer ) ) {
			return (string) $answer;
		}
		throw new QueryFailed( 'The driver answered a value that is not a scalar: ' . get_debug_type( $answer ) . '.' );
	}

	/** Rows affected, or a new id: a driver says true for a statement that touches no rows. */
	public static function count( mixed $answer ): int {
		if ( is_int( $answer ) ) {
			return $answer;
		}
		if ( is_string( $answer ) && ctype_digit( $answer ) ) {
			return (int) $answer;
		}
		return 0;
	}

	/** @return array<string, string|null> */
	private static function one( mixed $row ): array {
		if ( ! is_array( $row ) ) {
			throw new QueryFailed( 'The driver answered a row that is not an array: ' . get_debug_type( $row ) . '.' );
		}
		$typed = array();
		foreach ( $row as $column => $value ) {
			$typed[ (string) $column ] = self::value( $value );
		}
		return $typed;
	}
}
