<?php
declare(strict_types=1);

namespace FreeIntelligence\RateLimit;

/** Counters that forget themselves after a time to live. */
interface CounterStore {

	/** Zero for a counter that was never written or has expired. */
	public function get( string $key ): int;

	public function put( string $key, int $value, int $ttlSeconds ): void;
}
