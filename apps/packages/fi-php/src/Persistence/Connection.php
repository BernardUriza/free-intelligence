<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * The only seam to the database. Placeholders are wpdb's: %s, %d, %f. Rows are associative arrays whose
 * values are strings or null, whatever the driver handed over. Every method throws QueryFailed when the
 * database reports an error, and DuplicateKey on a unique-key clash.
 */
interface Connection {

	/** The table name with the site prefix in front. */
	public function table( string $name ): string;

	/**
	 * @param list<int|float|string> $params
	 * @return array<string, string|null>|null
	 */
	public function row( string $sql, array $params = array() ): ?array;

	/**
	 * @param list<int|float|string> $params
	 * @return list<array<string, string|null>>
	 */
	public function rows( string $sql, array $params = array() ): array;

	/**
	 * @param list<int|float|string> $params
	 * @return list<string|null> The first column of every row.
	 */
	public function column( string $sql, array $params = array() ): array;

	/** @param list<int|float|string> $params */
	public function value( string $sql, array $params = array() ): ?string;

	/**
	 * @param list<int|float|string> $params
	 * @return int Rows affected; 0 for a statement that touches none.
	 */
	public function execute( string $sql, array $params = array() ): int;

	/**
	 * @param string                     $table Full table name, prefix included.
	 * @param array<string, scalar|null> $data
	 * @return int The new auto-increment id, 0 for a table without one.
	 */
	public function insert( string $table, array $data ): int;

	/** Escapes % and _ so the text matches itself inside a LIKE pattern. */
	public function escapeLike( string $text ): string;

	/** The tail of every CREATE TABLE: default charset and collation. */
	public function charsetCollate(): string;
}
