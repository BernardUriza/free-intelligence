<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** Brings tables in line with their CREATE TABLE statements, creating or altering as needed. */
interface SchemaApplier {

	/** @param list<string> $statements */
	public function apply( array $statements ): void;
}
