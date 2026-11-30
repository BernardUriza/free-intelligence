<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** A named lock with an owner and an expiry, shared by every process that reaches the same store. */
interface LockStore {

	/** One attempt, no waiting: true when this owner now holds the key, false when someone else does. */
	public function acquire( string $key, string $owner, int $ttlSeconds ): bool;

	/** Lets go only if this owner still holds the key; a lock taken over after it expired stays with its new owner. */
	public function release( string $key, string $owner ): void;

	/** @return int How many expired locks were removed. */
	public function pruneExpired(): int;
}
