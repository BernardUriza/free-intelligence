<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence;

use FreeIntelligence\Persistence\Connection;
use FreeIntelligence\Persistence\DuplicateKey;

/** A locks table held in memory, answering exactly the statements TableLockStore sends, with its PRIMARY KEY. */
final class LockTable implements Connection {

	/** @var array<string, array{owner: string, expires: string}> */
	public array $rows = array();

	public function table( string $name ): string {
		return 'wp_' . $name;
	}

	public function execute( string $sql, array $params = array() ): int {
		$key    = str_contains( $sql, 'lock_key = %s' ) ? (string) array_shift( $params ) : null;
		$now    = (string) $params[0];
		$before = count( $this->rows );
		foreach ( $this->rows as $lock => $row ) {
			if ( ( null === $key || $key === $lock ) && $row['expires'] < $now ) {
				unset( $this->rows[ $lock ] );
			}
		}
		return $before - count( $this->rows );
	}

	public function insert( string $table, array $data ): int {
		if ( isset( $this->rows[ $data['lock_key'] ] ) ) {
			throw new DuplicateKey( "Duplicate entry '{$data['lock_key']}' for key 'PRIMARY'", DuplicateKey::MYSQL_ERRNO );
		}
		$this->rows[ (string) $data['lock_key'] ] = array( 'owner' => (string) $data['owner'], 'expires' => (string) $data['expires'] );
		return 0;
	}

	public function delete( string $table, array $where ): int {
		$row = $this->rows[ $where['lock_key'] ] ?? null;
		if ( null === $row || $row['owner'] !== $where['owner'] ) {
			return 0;
		}
		unset( $this->rows[ $where['lock_key'] ] );
		return 1;
	}

	public function row( string $sql, array $params = array() ): ?array {
		throw new \LogicException( 'Not used by the lock store.' );
	}

	public function rows( string $sql, array $params = array() ): array {
		throw new \LogicException( 'Not used by the lock store.' );
	}

	public function column( string $sql, array $params = array() ): array {
		throw new \LogicException( 'Not used by the lock store.' );
	}

	public function value( string $sql, array $params = array() ): ?string {
		throw new \LogicException( 'Not used by the lock store.' );
	}

	public function update( string $table, array $data, array $where ): int {
		throw new \LogicException( 'Not used by the lock store.' );
	}

	public function escapeLike( string $text ): string {
		return $text;
	}

	public function charsetCollate(): string {
		return 'DEFAULT CHARACTER SET utf8mb4';
	}

	public function lastError(): string {
		return '';
	}
}
