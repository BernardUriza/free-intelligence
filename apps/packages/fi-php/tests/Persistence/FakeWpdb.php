<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence;

/** Just enough of WordPress's wpdb to watch what WpdbConnection asks of it. */
final class FakeWpdb {

	public string $prefix = 'wp_';

	public string $last_error = '';

	public int $insert_id = 0;

	public mixed $dbh = null;

	/** @var list<array{0: string, 1: mixed}> */
	public array $calls = array();

	public mixed $result = null;

	public ?string $error = null;

	public ?string $prepared = '';

	private bool $suppress = false;

	public function prepare( string $sql, mixed ...$args ): ?string {
		$this->calls[] = array( 'prepare', array( $sql, $args ) );
		if ( null === $this->prepared ) {
			return null;
		}
		return (string) preg_replace_callback(
			'/%[sdf]/',
			function ( array $match ) use ( &$args ): string {
				$arg = array_shift( $args );
				return match ( $match[0] ) {
					'%d' => (string) (int) $arg,
					'%f' => (string) (float) $arg,
					default => "'" . addslashes( (string) $arg ) . "'",
				};
			},
			$sql
		);
	}

	public function suppress_errors( bool $suppress = true ): bool {
		$before         = $this->suppress;
		$this->suppress = $suppress;
		return $before;
	}

	public function suppressing(): bool {
		return $this->suppress;
	}

	public function get_row( string $sql, string $output ): mixed {
		return $this->call( 'get_row', array( $sql, $output ) );
	}

	public function get_results( string $sql, string $output ): mixed {
		return $this->call( 'get_results', array( $sql, $output ) );
	}

	public function get_col( string $sql ): mixed {
		return $this->call( 'get_col', array( $sql ) );
	}

	public function get_var( string $sql ): mixed {
		return $this->call( 'get_var', array( $sql ) );
	}

	public function query( string $sql ): mixed {
		return $this->call( 'query', array( $sql ) );
	}

	/** @param array<string, mixed> $data */
	public function insert( string $table, array $data ): mixed {
		return $this->call( 'insert', array( $table, $data ) );
	}

	/**
	 * @param array<string, mixed> $data
	 * @param array<string, mixed> $where
	 */
	public function update( string $table, array $data, array $where ): mixed {
		return $this->call( 'update', array( $table, $data, $where ) );
	}

	/** @param array<string, mixed> $where */
	public function delete( string $table, array $where ): mixed {
		return $this->call( 'delete', array( $table, $where ) );
	}

	public function esc_like( string $text ): string {
		return addcslashes( $text, '_%\\' );
	}

	public function get_charset_collate(): string {
		return 'DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_520_ci';
	}

	/** @param list<mixed> $args */
	private function call( string $method, array $args ): mixed {
		$this->last_error = '';
		$this->calls[]    = array( $method, $args );
		if ( null !== $this->error ) {
			$this->last_error = $this->error;
			return in_array( $method, array( 'get_row', 'get_results', 'get_col', 'get_var' ), true ) ? null : false;
		}
		return $this->result;
	}
}
