<?php
declare(strict_types=1);

namespace FreeIntelligence\Csv;

final class Csv {

	public const BOM = "\xEF\xBB\xBF";

	private const FORMULA_TRIGGERS = array( '=', '+', '-', '@', "\t", "\r" );

	/** @param array<int, scalar|null> $cells */
	public static function row( array $cells ): string {
		return implode( ',', array_map( array( self::class, 'cell' ), $cells ) ) . "\r\n";
	}

	// A spreadsheet runs a cell starting with = + - @ as a formula; the apostrophe keeps it text.
	public static function cell( mixed $value ): string {
		$text = is_scalar( $value ) || $value instanceof \Stringable ? (string) $value : '';
		if ( '' !== $text && in_array( $text[0], self::FORMULA_TRIGGERS, true ) ) {
			$text = "'" . $text;
		}
		return '"' . str_replace( '"', '""', $text ) . '"';
	}
}
