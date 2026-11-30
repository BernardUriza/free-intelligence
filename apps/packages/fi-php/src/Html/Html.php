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
	 * An element whose children are escaped unless they are Raw, returned as Raw so calls nest.
	 *
	 * @param array<string, string|int|bool|null> $attributes
	 */
	public static function tag( string $tag, array $attributes = array(), string|Raw ...$children ): Raw {
		return new Raw( self::element( $tag, $attributes, self::content( ...$children ) ) );
	}

	/**
	 * @param list<string|Raw>                    $items      One list item each.
	 * @param array<string, string|int|bool|null> $attributes
	 */
	public static function items( array $items, string $tag = 'ul', array $attributes = array() ): Raw {
		return self::tag( $tag, $attributes, ...array_map( static fn( string|Raw $item ): Raw => self::tag( 'li', array(), $item ), $items ) );
	}

	/**
	 * A whole page. The title is escaped; head and body are markup.
	 *
	 * @param array<string, string|int|bool|null> $bodyAttributes
	 */
	public static function document( string $lang, string $title, Raw $body, ?Raw $head = null, array $bodyAttributes = array() ): string {
		$inner = self::element( 'meta', array( 'charset' => 'utf-8' ) )
			. self::element( 'meta', array( 'name' => 'viewport', 'content' => 'width=device-width, initial-scale=1' ) )
			. self::element( 'title', array(), self::escape( $title ) )
			. ( null === $head ? '' : $head->html );
		return '<!doctype html>' . self::element( 'html', array( 'lang' => $lang ), self::element( 'head', array(), $inner ) . self::element( 'body', $bodyAttributes, $body->html ) );
	}

	public static function raw( string $html ): Raw {
		return new Raw( $html );
	}

	/** Plain strings are escaped as text; Raw parts are printed as they are. */
	public static function content( string|Raw ...$parts ): string {
		$html = '';
		foreach ( $parts as $part ) {
			$html .= $part instanceof Raw ? $part->html : self::escape( $part );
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
