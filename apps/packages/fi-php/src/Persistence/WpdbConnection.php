<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** The one class that touches WordPress's $wpdb. Errors become exceptions instead of log lines. */
final class WpdbConnection implements Connection {

	/** @param object $wpdb The global \wpdb instance; typed loosely because the library carries no WordPress stubs. */
	public function __construct( private readonly object $wpdb ) {}

	public function table( string $name ): string {
		return $this->wpdb->prefix . $name;
	}

	public function row( string $sql, array $params = array() ): ?array {
		$row = $this->run( fn() => $this->wpdb->get_row( $this->prepare( $sql, $params ), 'ARRAY_A' ) );
		return is_array( $row ) ? $row : null;
	}

	public function rows( string $sql, array $params = array() ): array {
		$rows = $this->run( fn() => $this->wpdb->get_results( $this->prepare( $sql, $params ), 'ARRAY_A' ) );
		return is_array( $rows ) ? array_values( $rows ) : array();
	}

	public function column( string $sql, array $params = array() ): array {
		$column = $this->run( fn() => $this->wpdb->get_col( $this->prepare( $sql, $params ) ) );
		return is_array( $column ) ? array_values( $column ) : array();
	}

	public function value( string $sql, array $params = array() ): ?string {
		$value = $this->run( fn() => $this->wpdb->get_var( $this->prepare( $sql, $params ) ) );
		return null === $value ? null : (string) $value;
	}

	public function execute( string $sql, array $params = array() ): int {
		return $this->affected( $this->run( fn() => $this->wpdb->query( $this->prepare( $sql, $params ) ) ), 'Statement failed.' );
	}

	public function insert( string $table, array $data ): int {
		$this->affected( $this->run( fn() => $this->wpdb->insert( $table, $data ) ), "Insert into {$table} failed." );
		return (int) $this->wpdb->insert_id;
	}

	public function update( string $table, array $data, array $where ): int {
		return $this->affected( $this->run( fn() => $this->wpdb->update( $table, $data, $where ) ), "Update of {$table} failed." );
	}

	public function delete( string $table, array $where ): int {
		return $this->affected( $this->run( fn() => $this->wpdb->delete( $table, $where ) ), "Delete from {$table} failed." );
	}

	public function escapeLike( string $text ): string {
		return (string) $this->wpdb->esc_like( $text );
	}

	public function charsetCollate(): string {
		return (string) $this->wpdb->get_charset_collate();
	}

	public function lastError(): string {
		return (string) $this->wpdb->last_error;
	}

	/** @param list<scalar> $params */
	private function prepare( string $sql, array $params ): string {
		if ( array() === $params ) {
			return $sql;
		}
		$prepared = $this->wpdb->prepare( $sql, ...$params );
		if ( ! is_string( $prepared ) ) {
			throw new QueryFailed( "Could not prepare: {$sql}" );
		}
		return $prepared;
	}

	private function run( callable $call ): mixed {
		$before = $this->wpdb->suppress_errors( true );
		try {
			$result = $call();
		} finally {
			$this->wpdb->suppress_errors( $before );
		}
		if ( '' !== $this->lastError() ) {
			throw $this->failure( $this->lastError() );
		}
		return $result;
	}

	private function affected( mixed $result, string $fallback ): int {
		if ( false === $result ) {
			throw $this->failure( '' === $this->lastError() ? $fallback : $this->lastError() );
		}
		return is_int( $result ) ? $result : 0;
	}

	private function failure( string $message ): QueryFailed {
		$dbh   = $this->wpdb->dbh ?? null;
		$errno = $dbh instanceof \mysqli ? (int) $dbh->errno : 0;
		return DuplicateKey::matches( $errno, $message ) ? new DuplicateKey( $message, DuplicateKey::MYSQL_ERRNO ) : new QueryFailed( $message, $errno );
	}
}
