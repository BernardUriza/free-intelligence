<?php
declare(strict_types=1);

namespace FreeIntelligence\Form;

/**
 * Text is kept as the person typed it and escaped where it is shown. Nothing here strips
 * markup: strip_tags() cuts "pressure <90/60 since Monday" at the less-than sign.
 */
final class Text {

	/** One line of text: no control characters, single spaces. */
	public static function line( string $raw ): string {
		return trim( (string) preg_replace( '/[\s\x00-\x1F\x7F]+/u', ' ', self::validUtf8( $raw ) ) );
	}

	/** Text that keeps its line breaks. */
	public static function block( string $raw ): string {
		$text = str_replace( array( "\r\n", "\r" ), "\n", self::validUtf8( $raw ) );
		return trim( (string) preg_replace( '/[\x00-\x09\x0B-\x1F\x7F]/u', '', $text ) );
	}

	public static function digits( string $value ): string {
		return (string) preg_replace( '/\D/', '', $value );
	}

	private static function validUtf8( string $raw ): string {
		return mb_check_encoding( $raw, 'UTF-8' ) ? $raw : '';
	}
}
