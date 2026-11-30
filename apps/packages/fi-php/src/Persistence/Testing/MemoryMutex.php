<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence\Testing;

use FreeIntelligence\Persistence\Mutex;
use FreeIntelligence\Persistence\MutexBusy;

/** A Mutex for unit tests: it runs the work at once, and a key marked with occupy() answers busy. */
final class MemoryMutex implements Mutex {

	/** @var array<string, true> */
	private array $occupied = array();

	/** @var list<string> */
	private array $held = array();

	private bool $holding = false;

	/** Another process holds this key until free() is called. */
	public function occupy( string $key ): self {
		$this->occupied[ $key ] = true;
		return $this;
	}

	public function free( string $key ): self {
		unset( $this->occupied[ $key ] );
		return $this;
	}

	/** @return list<string> Every key held so far, in order. */
	public function held(): array {
		return $this->held;
	}

	public function hold( string $key, callable $work ): mixed {
		if ( isset( $this->occupied[ $key ] ) ) {
			throw new MutexBusy( "Mutex {$key} is held by another process." );
		}
		if ( $this->holding ) {
			throw new \LogicException( 'A mutex is already held; starting a second transaction would commit the first.' );
		}
		$this->held[]  = $key;
		$this->holding = true;
		try {
			return $work();
		} finally {
			$this->holding = false;
		}
	}

	public function holding(): bool {
		return $this->holding;
	}
}
