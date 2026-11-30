<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** The one class that touches WordPress's $wpdb. Errors become exceptions instead of log lines. */
final class WpdbConnection implements Connection {

	/** @param \wpdb $wpdb The global instance. Typed as object so the library needs no WordPress to load. */
	public function __construct( private readonly object $wpdb ) {}

	public function table( string $name ): string {
		return $this->wpdb->prefix . $name;
	}

	public function row( string $sql, array $params = array() ): ?array {
		return Rows::row( $this->run( fn() => $this->wpdb->get_row( $this->prepare( $sql, $params ), 'ARRAY_A' ) ) );
	}

	public function rows( string $sql, array $params = array() ): array {
		return Rows::rows( $this->run( fn() => $this->wpdb->get_results( $this->prepare( $sql, $params ), 'ARRAY_A' ) ) );
	}

	public function column( string $sql, array $params = array() ): array {
		return Rows::column( $this->run( fn() => $this->wpdb->get_col( $this->prepare( $sql, $params ) ) ) );
	}

	public function value( string $sql, array $params = array() ): ?string {
		return Rows::value( $this->run( fn() => $this->wpdb->get_var( $this->prepare( $sql, $params ) ) ) );
	}

	public function execute( string $sql, array $params = array() ): int {
		return $this->affected( $this->run( fn() => $this->wpdb->query( $this->prepare( $sql, $params ) ) ), 'Statement failed.' );
	}

	public function insert( string $table, array $data ): int {
		$this->affected( $this->run( fn() => $this->wpdb->insert( $table, $data ) ), "Insert into {$table} failed." );
		return Rows::count( $this->wpdb->insert_id );
	}

	public function escapeLike( string $text ): string {
		return $this->wpdb->esc_like( $text );
	}

	public function charsetCollate(): string {
		return $this->wpdb->get_charset_collate();
	}

	/** @param list<int|float|string> $params */
	private function prepare( string $sql, array $params ): string {
		if ( array() === $params ) {
			return $sql;
		}
		$prepared = $this->wpdb->prepare( $sql, ...$params );
		if ( ! is_string( $prepared ) || '' === $prepared ) {
			throw new QueryFailed( "Could not prepare: {$sql}" );
		}
		return $prepared;
	}

	/**
	 * @template T
	 * @param callable(): T $call
	 * @return T
	 */
	private function run( callable $call ): mixed {
		$before = $this->wpdb->suppress_errors( true );
		try {
			$result = $call();
		} finally {
			$this->wpdb->suppress_errors( $before );
		}
		if ( '' !== $this->wpdb->last_error ) {
			throw $this->failure( $this->wpdb->last_error );
		}
		return $result;
	}

	// wpdb answers false for a statement that failed even when it left no error text.
	private function affected( mixed $result, string $fallback ): int {
		if ( false === $result ) {
			throw $this->failure( $fallback );
		}
		return Rows::count( $result );
	}

	private function failure( string $message ): QueryFailed {
		$dbh   = $this->wpdb->dbh;
		$errno = $dbh instanceof \mysqli ? $dbh->errno : 0;
		return DuplicateKey::matches( $errno, $message ) ? new DuplicateKey( $message, DuplicateKey::MYSQL_ERRNO ) : new QueryFailed( $message, $errno );
	}
}
