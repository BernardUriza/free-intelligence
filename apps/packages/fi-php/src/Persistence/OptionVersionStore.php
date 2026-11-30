<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** One WordPress option per module. A module without a named option uses "<module>_schema_version". */
final class OptionVersionStore implements VersionStore {

	private readonly \Closure $read;

	private readonly \Closure $write;

	/**
	 * @param array<string, string>                 $options Module name to option name, to keep the options a site already has.
	 * @param (callable(string, mixed): mixed)|null $read    get_option() when left out.
	 * @param (callable(string, string): mixed)|null $write  update_option() when left out.
	 */
	public function __construct( private readonly array $options = array(), ?callable $read = null, ?callable $write = null ) {
		$this->read  = null === $read ? WordPressFunction::named( 'get_option' ) : \Closure::fromCallable( $read );
		$this->write = null === $write ? WordPressFunction::named( 'update_option' ) : \Closure::fromCallable( $write );
	}

	public function option( string $module ): string {
		if ( '' === $module ) {
			throw new \InvalidArgumentException( 'A module needs a name.' );
		}
		return $this->options[ $module ] ?? $module . '_schema_version';
	}

	/** An option WordPress does not have reads as false there, and as null here. */
	public function get( string $module ): ?string {
		$value = ( $this->read )( $this->option( $module ), false );
		return is_string( $value ) || is_int( $value ) || is_float( $value ) ? (string) $value : null;
	}

	public function set( string $module, string $version ): void {
		( $this->write )( $this->option( $module ), $version );
	}
}
