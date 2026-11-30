<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** Where SchemaMigrator remembers the schema version each module last applied. */
interface VersionStore {

	public function get( string $module ): ?string;

	public function set( string $module, string $version ): void;
}
