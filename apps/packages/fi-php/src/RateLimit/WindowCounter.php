<?php
declare(strict_types=1);

namespace FreeIntelligence\RateLimit;

/**
 * At most $max uses of a key per window. Every allowed use rewrites the counter with a fresh time to live,
 * so the window runs from the last allowed use; a denied use writes nothing.
 */
final class WindowCounter {

	public function __construct( private readonly CounterStore $store ) {}

	public function allows( string $key, int $max, int $windowSeconds ): bool {
		$uses = $this->store->get( $key );
		if ( $uses >= $max ) {
			return false;
		}
		$this->store->put( $key, $uses + 1, $windowSeconds );
		return true;
	}
}
