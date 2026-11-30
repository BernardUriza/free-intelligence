<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** Modules register their tables under a version; migrate() applies a module only when its version changed. */
final class SchemaMigrator {

	/** @var array<string, array{version: string, statements: list<string>}> */
	private array $modules = array();

	public function __construct(
		private readonly SchemaApplier $applier,
		private readonly VersionStore $versions,
	) {}

	/** @param list<string> $statements CREATE TABLE statements, in the shape dbDelta() expects. */
	public function register( string $module, string $version, array $statements ): self {
		if ( '' === $module || '' === $version ) {
			throw new \InvalidArgumentException( 'A module needs a name and a version.' );
		}
		if ( isset( $this->modules[ $module ] ) ) {
			throw new \InvalidArgumentException( "Module already registered: {$module}." );
		}
		$this->modules[ $module ] = array(
			'version'    => $version,
			'statements' => array_values( $statements ),
		);
		return $this;
	}

	/** @return list<string> The modules whose stored version differs from the registered one. */
	public function pending(): array {
		$pending = array();
		foreach ( $this->modules as $module => $definition ) {
			if ( $this->versions->get( $module ) !== $definition['version'] ) {
				$pending[] = $module;
			}
		}
		return $pending;
	}

	/** @return list<string> The modules applied, in registration order. A failure leaves its version unrecorded. */
	public function migrate(): array {
		$applied = $this->pending();
		foreach ( $applied as $module ) {
			$this->applier->apply( $this->modules[ $module ]['statements'] );
			$this->versions->set( $module, $this->modules[ $module ]['version'] );
		}
		return $applied;
	}
}
