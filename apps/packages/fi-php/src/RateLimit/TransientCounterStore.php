<?php
declare(strict_types=1);

namespace FreeIntelligence\RateLimit;

use FreeIntelligence\Persistence\WordPressFunction;

/** One WordPress transient per counter, named $prefix . md5($key) so any key fits the transient name limit. */
final class TransientCounterStore implements CounterStore {

	private readonly \Closure $read;

	private readonly \Closure $write;

	/**
	 * @param (callable(string): mixed)|null           $read  get_transient() when left out.
	 * @param (callable(string, mixed, int): mixed)|null $write set_transient() when left out.
	 */
	public function __construct( private readonly string $prefix, ?callable $read = null, ?callable $write = null ) {
		$this->read  = null === $read ? WordPressFunction::named( 'get_transient' ) : \Closure::fromCallable( $read );
		$this->write = null === $write ? WordPressFunction::named( 'set_transient' ) : \Closure::fromCallable( $write );
	}

	public function name( string $key ): string {
		return $this->prefix . md5( $key );
	}

	/** A missing transient reads as false in WordPress, and as zero here. */
	public function get( string $key ): int {
		$value = ( $this->read )( $this->name( $key ) );
		return is_int( $value ) || is_string( $value ) && is_numeric( $value ) ? (int) $value : 0;
	}

	public function put( string $key, int $value, int $ttlSeconds ): void {
		( $this->write )( $this->name( $key ), $value, $ttlSeconds );
	}
}
