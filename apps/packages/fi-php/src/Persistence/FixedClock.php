<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** A clock that only moves when told to, for tests. */
final class FixedClock implements Clock {

	public function __construct( private \DateTimeImmutable $now ) {}

	/** @param \DateTimeZone|null $zone UTC when left out, as SystemClock. */
	public static function at( string $time, ?\DateTimeZone $zone = null ): self {
		try {
			return new self( new \DateTimeImmutable( $time, $zone ?? new \DateTimeZone( 'UTC' ) ) );
		} catch ( \Exception $failure ) {
			throw new \InvalidArgumentException( "Not a time: {$time}", 0, $failure );
		}
	}

	public function now(): \DateTimeImmutable {
		return $this->now;
	}

	public function advance( int $seconds ): void {
		$this->now = $this->now->modify( sprintf( '%+d seconds', $seconds ) );
	}
}
