<?php
declare(strict_types=1);

namespace FreeIntelligence\RateLimit;

use FreeIntelligence\Persistence\Clock;
use FreeIntelligence\Persistence\SystemClock;

/** Counters in memory, for tests; a FixedClock lets a test walk past the time to live. */
final class MemoryCounterStore implements CounterStore {

	/** @var array<string, array{value: int, expires: int}> */
	private array $counters = array();

	private readonly Clock $clock;

	public function __construct( ?Clock $clock = null ) {
		$this->clock = $clock ?? new SystemClock();
	}

	public function get( string $key ): int {
		$counter = $this->counters[ $key ] ?? null;
		if ( null === $counter || $counter['expires'] <= $this->clock->now()->getTimestamp() ) {
			return 0;
		}
		return $counter['value'];
	}

	public function put( string $key, int $value, int $ttlSeconds ): void {
		$this->counters[ $key ] = array( 'value' => $value, 'expires' => $this->clock->now()->getTimestamp() + $ttlSeconds );
	}
}
