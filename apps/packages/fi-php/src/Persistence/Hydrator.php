<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** Turns a row into an entity and back, so the entity never has to know the database. */
interface Hydrator {

	/** @param array<string, string|null> $row */
	public function hydrate( array $row ): object;

	/** @return array<string, scalar|null> */
	public function extract( object $entity ): array;
}
