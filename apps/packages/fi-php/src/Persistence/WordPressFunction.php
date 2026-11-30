<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * A WordPress function taken by name, so the library loads and is analysed without WordPress.
 *
 * @internal
 */
final class WordPressFunction {

	public static function named( string $function ): \Closure {
		if ( ! is_callable( $function ) ) {
			throw new \LogicException( "{$function}() is not available outside WordPress; pass a callable." );
		}
		return \Closure::fromCallable( $function );
	}
}
