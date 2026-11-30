<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** A named lock every process sharing the database respects; the work runs while it is held. */
interface Mutex {

	/**
	 * @template T
	 * @param callable(): T $work Database work only: a slow remote call here keeps everyone else waiting.
	 * @return T
	 * @throws MutexBusy When the lock could not be taken within the wait.
	 */
	public function hold( string $key, callable $work ): mixed;

	/** True while this process is inside hold(). */
	public function holding(): bool;
}
