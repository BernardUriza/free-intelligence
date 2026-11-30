<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

final class SystemClock implements Clock {

	private readonly \DateTimeZone $zone;

	/** @param \DateTimeZone|null $zone UTC when left out. */
	public function __construct( ?\DateTimeZone $zone = null ) {
		$this->zone = $zone ?? new \DateTimeZone( 'UTC' );
	}

	public function now(): \DateTimeImmutable {
		return new \DateTimeImmutable( 'now', $this->zone );
	}
}
