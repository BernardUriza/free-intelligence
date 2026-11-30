<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * One row per key, locked with SELECT … FOR UPDATE inside a transaction. The database frees it on commit,
 * on rollback and when the connection dies, so there is no expiry for a slow holder to outlive.
 */
final class RowMutex implements Mutex {

	public const KEY_LENGTH   = 64;
	public const WAIT_SECONDS = 5;

	private const LOCK_WAIT_TIMEOUT = 1205;
	private const DEADLOCK          = 1213;

	private readonly string $table;

	private bool $holding = false;

	/** @param string $table Without the site prefix; Connection::table() adds it. */
	public function __construct(
		private readonly Connection $connection,
		string $table = 'mutexes',
		private readonly int $waitSeconds = self::WAIT_SECONDS,
	) {
		if ( $waitSeconds < 1 ) {
			throw new \InvalidArgumentException( 'A mutex waits at least one second.' );
		}
		$this->table = $connection->table( $table );
	}

	/** The CREATE TABLE this mutex expects, ready for SchemaMigrator. Row locks need InnoDB, so it is named. */
	public function createStatement(): string {
		return "CREATE TABLE {$this->table} (
		lock_key varchar(" . self::KEY_LENGTH . ") NOT NULL,
		PRIMARY KEY  (lock_key)
		) ENGINE=InnoDB {$this->connection->charsetCollate()};";
	}

	public function hold( string $key, callable $work ): mixed {
		if ( '' === $key || strlen( $key ) > self::KEY_LENGTH ) {
			throw new \InvalidArgumentException( 'A mutex key is 1 to ' . self::KEY_LENGTH . ' bytes.' );
		}
		if ( $this->holding ) {
			throw new \LogicException( 'A mutex is already held; starting a second transaction would commit the first.' );
		}
		$waitBefore = $this->limitWait();
		try {
			$this->lock( $key );
			$this->holding = true;
			try {
				$result = $work();
			} catch ( \Throwable $failure ) {
				$this->connection->execute( 'ROLLBACK' );
				throw $failure;
			}
			$this->connection->execute( 'COMMIT' );
			return $result;
		} finally {
			$this->holding = false;
			$this->restoreWait( $waitBefore );
		}
	}

	public function holding(): bool {
		return $this->holding;
	}

	// The locking read comes first in the transaction, so the plain reads after it see what earlier holders committed.
	private function lock( string $key ): void {
		try {
			$this->connection->execute( 'START TRANSACTION' );
			if ( $this->lockRow( $key ) ) {
				return;
			}
			$this->connection->execute( 'ROLLBACK' );
			$this->connection->execute( "INSERT IGNORE INTO {$this->table} (lock_key) VALUES (%s)", array( $key ) );
			$this->connection->execute( 'START TRANSACTION' );
			if ( $this->lockRow( $key ) ) {
				return;
			}
		} catch ( QueryFailed $failure ) {
			$this->connection->execute( 'ROLLBACK' );
			if ( in_array( $failure->getCode(), array( self::LOCK_WAIT_TIMEOUT, self::DEADLOCK ), true ) ) {
				throw new MutexBusy( "Mutex {$key} is held by another process.", 0, $failure );
			}
			throw $failure;
		}
		$this->connection->execute( 'ROLLBACK' );
		throw new QueryFailed( "The row of mutex {$key} could not be created." );
	}

	private function lockRow( string $key ): bool {
		return null !== $this->connection->value( "SELECT lock_key FROM {$this->table} WHERE lock_key = %s FOR UPDATE", array( $key ) );
	}

	private function limitWait(): ?string {
		$before = $this->connection->value( 'SELECT @@SESSION.innodb_lock_wait_timeout' );
		$this->connection->execute( 'SET SESSION innodb_lock_wait_timeout = %d', array( $this->waitSeconds ) );
		return $before;
	}

	private function restoreWait( ?string $before ): void {
		if ( null !== $before && ctype_digit( $before ) ) {
			$this->connection->execute( 'SET SESSION innodb_lock_wait_timeout = %d', array( (int) $before ) );
		}
	}
}
