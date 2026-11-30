<?php
// The part of WordPress's wpdb that WpdbConnection uses, so static analysis knows its shape without WordPress.
class wpdb {

	public string $prefix = '';

	public string $last_error = '';

	public int $insert_id = 0;

	public mixed $dbh = null;

	public function prepare( string $query, mixed ...$args ): ?string {
		return null;
	}

	public function suppress_errors( bool $suppress = true ): bool {
		return false;
	}

	public function get_row( ?string $query = null, string $output = 'OBJECT', int $y = 0 ): mixed {
		return null;
	}

	public function get_results( ?string $query = null, string $output = 'OBJECT' ): mixed {
		return null;
	}

	/** @return list<mixed> */
	public function get_col( ?string $query = null, int $x = 0 ): array {
		return array();
	}

	public function get_var( ?string $query = null, int $x = 0, int $y = 0 ): mixed {
		return null;
	}

	public function query( string $query ): int|bool {
		return false;
	}

	/** @param array<string, mixed> $data */
	public function insert( string $table, array $data ): int|false {
		return false;
	}

	public function esc_like( string $text ): string {
		return $text;
	}

	public function get_charset_collate(): string {
		return '';
	}
}
