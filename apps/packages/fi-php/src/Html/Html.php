<?php
declare(strict_types=1);

namespace FreeIntelligence\Html;

final class Html {

	private const VOID_ELEMENTS = array( 'input', 'br', 'hr', 'img', 'meta', 'link' );

	public static function escape( string $text ): string {
		return htmlspecialchars( $text, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8' );
	}

	/**
	 * @param array<string, string|int|bool|null> $attributes true renders a bare attribute; false and null are left out.
	 */
	public static function attributes( array $attributes ): string {
		$html = '';
		foreach ( $attributes as $name => $value ) {
			if ( false === $value || null === $value ) {
				continue;
			}
			$html .= true === $value ? ' ' . self::escape( $name ) : sprintf( ' %s="%s"', self::escape( $name ), self::escape( (string) $value ) );
		}
		return $html;
	}

	/**
	 * @param array<string, string|int|bool|null> $attributes
	 * @param string                              $innerHtml Already escaped markup.
	 */
	public static function element( string $tag, array $attributes = array(), string $innerHtml = '' ): string {
		$open = '<' . $tag . self::attributes( $attributes ) . '>';
		return in_array( $tag, self::VOID_ELEMENTS, true ) ? $open : $open . $innerHtml . "</{$tag}>";
	}
}
