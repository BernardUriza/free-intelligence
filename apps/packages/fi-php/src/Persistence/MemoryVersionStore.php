<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** Versions kept in an array, for tests and for a run that must not persist. */
final class MemoryVersionStore implements VersionStore {

	/** @param array<string, string> $versions */
	public function __construct( private array $versions = array() ) {}

	public function get( string $module ): ?string {
		return $this->versions[ $module ] ?? null;
	}

	public function set( string $module, string $version ): void {
		$this->versions[ $module ] = $version;
	}

	/** @return array<string, string> */
	public function all(): array {
		return $this->versions;
	}
}
