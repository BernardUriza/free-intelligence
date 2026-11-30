<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

use FreeIntelligence\Persistence\Sql\CriteriaSql;
use FreeIntelligence\Persistence\Sql\SelectSql;
use FreeIntelligence\Persistence\Sql\WriteSql;

/**
 * One table. A repository says what it wants (criteria, columns, order, changes); Sql\SelectSql and
 * Sql\WriteSql write the statement and this sends it. A criterion keyed by column is equality: null is
 * IS NULL, a list is IN. One without a key is a Condition. Every value read is a string or null.
 */
final class TableGateway {

	private readonly string $name;

	private readonly SelectSql $select;

	private readonly WriteSql $write;

	public function __construct(
		private readonly Connection $connection,
		string $table,
		private readonly string $primaryKey = 'id',
	) {
		CriteriaSql::identifier( $primaryKey );
		$this->name   = CriteriaSql::identifier( $connection->table( CriteriaSql::identifier( $table ) ) );
		$criteria     = new CriteriaSql( static fn( string $text ): string => $connection->escapeLike( $text ) );
		$this->select = new SelectSql( $this->name, $criteria );
		$this->write  = new WriteSql( $this->name, $criteria );
	}

	/** The full table name, prefix included. */
	public function name(): string {
		return $this->name;
	}

	/** Start here to describe the table; statement() gives the CREATE TABLE for SchemaMigrator. */
	public function definition(): TableDefinition {
		return new TableDefinition( $this->name, $this->connection->charsetCollate() );
	}

	/** @return array<string, string|null>|null */
	public function find( int|string $id ): ?array {
		return $this->findOneBy( array( $this->primaryKey => $id ) );
	}

	/**
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return list<array<string, string|null>>
	 */
	public function findBy( array $criteria = array(), array $orderBy = array(), ?int $limit = null ): array {
		return $this->connection->rows( ...$this->select->rows( null, false, $criteria, $orderBy, $limit ) );
	}

	/**
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return array<string, string|null>|null
	 */
	public function findOneBy( array $criteria, array $orderBy = array() ): ?array {
		return $this->findBy( $criteria, $orderBy, 1 )[0] ?? null;
	}

	/**
	 * Only these columns of each row.
	 *
	 * @param list<string>                $columns
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return list<array<string, string|null>>
	 */
	public function select( array $columns, array $criteria = array(), array $orderBy = array(), ?int $limit = null ): array {
		return $this->connection->rows( ...$this->select->rows( $columns, false, $criteria, $orderBy, $limit ) );
	}

	/**
	 * One column, as a list of its values.
	 *
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return list<string|null>
	 */
	public function pluck( string $column, array $criteria = array(), array $orderBy = array(), ?int $limit = null ): array {
		return $this->connection->column( ...$this->select->rows( array( $column ), false, $criteria, $orderBy, $limit ) );
	}

	/**
	 * The different values one column holds.
	 *
	 * @param array<int|string, mixed>    $criteria
	 * @param array<string, 'ASC'|'DESC'> $orderBy
	 * @return list<string|null>
	 */
	public function distinct( string $column, array $criteria = array(), array $orderBy = array() ): array {
		return $this->connection->column( ...$this->select->rows( array( $column ), true, $criteria, $orderBy, null ) );
	}

	/** @param array<int|string, mixed> $criteria Plain criteria and conditions; not notExists(). */
	public function exists( array $criteria ): bool {
		return null !== $this->connection->value( ...$this->select->exists( $criteria ) );
	}

	/**
	 * The largest value of the column among the rows that match; null when none does.
	 *
	 * @param array<int|string, mixed> $criteria Plain criteria and conditions; not notExists().
	 */
	public function max( string $column, array $criteria = array() ): ?string {
		return $this->connection->value( ...$this->select->max( $column, $criteria ) );
	}

	/** @param array<string, scalar|null> $row */
	public function insert( array $row ): int {
		return $this->connection->insert( $this->name, WriteSql::row( $row ) );
	}

	/**
	 * Inserts the row; if its primary or unique key is already there, only $updateColumns of that row
	 * change and every other column, the id included, keeps what it had.
	 *
	 * @param array<string, scalar|null> $row
	 * @param list<string>               $updateColumns Columns of $row to overwrite; at least one column stays out, as the key.
	 */
	public function upsert( array $row, array $updateColumns ): int {
		return $this->connection->execute( ...$this->write->upsert( $row, $updateColumns ) );
	}

	/**
	 * Deletes the row that holds this primary key and inserts this one: a column left out goes back to its
	 * default. The row must name its primary key; for a table with an auto-increment id prefer upsert().
	 *
	 * @param array<string, scalar|null> $row
	 */
	public function replace( array $row ): int {
		return $this->connection->execute( ...$this->write->replace( $row, $this->primaryKey ) );
	}

	/**
	 * One UPDATE statement: the criteria are checked and the changes written together, so a guard in the
	 * criteria holds under concurrency.
	 *
	 * @param array<string, scalar|Increment|null> $changes
	 * @param array<int|string, mixed>             $criteria Never empty.
	 * @return int Rows changed.
	 */
	public function update( array $changes, array $criteria ): int {
		return $this->connection->execute( ...$this->write->update( $changes, $criteria ) );
	}

	/**
	 * @param array<int|string, mixed> $criteria Never empty.
	 * @return int Rows deleted.
	 */
	public function delete( array $criteria ): int {
		return $this->connection->execute( ...$this->write->delete( $criteria ) );
	}

	/**
	 * No row of THIS gateway's table matches; it goes in the criteria of a read of any table. Inside,
	 * Condition::outer() ties a row to the one being selected. It cannot hold another notExists().
	 *
	 * @param array<int|string, mixed> $criteria
	 */
	public function notExists( array $criteria ): Condition {
		return Condition::notExists( $this->name, $criteria );
	}
}
