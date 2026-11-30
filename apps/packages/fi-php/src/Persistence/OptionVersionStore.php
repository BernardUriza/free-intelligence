<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** One WordPress option per module. A module without a named option uses "<module>_schema_version". */
final class OptionVersionStore implements VersionStore {

	/** @var callable(string, mixed): mixed */
	private $read;

	/** @var callable(string, string): mixed */
	private $write;

	/**
	 * @param array<string, string> $options Module name to option name, to keep the options a site already has.
	 * @param callable|null         $read    get_option(), and $write update_option(), when left out.
	 */
	public function __construct( private readonly array $options = array(), ?callable $read = null, ?callable $write = null ) {
		$this->read  = $read ?? 'get_option';
		$this->write = $write ?? 'update_option';
	}

	public function option( string $module ): string {
		return $this->options[ $module ] ?? $module . '_schema_version';
	}

	public function get( string $module ): ?string {
		$value = ( $this->read )( $this->option( $module ), false );
		return is_scalar( $value ) && false !== $value ? (string) $value : null;
	}

	public function set( string $module, string $version ): void {
		( $this->write )( $this->option( $module ), $version );
	}
}
