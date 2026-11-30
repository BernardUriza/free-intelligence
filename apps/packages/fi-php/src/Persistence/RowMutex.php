<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

use FreeIntelligence\Persistence\Sql\CriteriaSql;

/**
 * One row per key, locked with SELECT … FOR UPDATE inside a transaction. The database frees it on commit,
 * on rollback and when the connection dies, so there is no expiry for a slow holder to outlive.
 */
final class RowMutex implements Mutex {

	public const KEY_LENGTH   = 64;
	public const WAIT_SECONDS = 5;

	private const LOCK_WAIT_TIMEOUT = 1205;
	private const DEADLOCK          = 1213;

	// The row is missing only the first time a key is used: one try to lock it, one more after creating it.
	private const ATTEMPTS = 2;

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
		$this->table = CriteriaSql::identifier( $connection->table( CriteriaSql::identifier( $table ) ) );
	}

	/** The CREATE TABLE this mutex expects, ready for SchemaMigrator. Row locks need InnoDB, which every definition names. */
	public function createStatement(): string {
		return ( new TableDefinition( $this->table, $this->connection->charsetCollate() ) )
			->string( 'lock_key', self::KEY_LENGTH )
			->primary( 'lock_key' )
			->statement();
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
				$this->connection->execute( 'COMMIT' );
			} catch ( \Throwable $failure ) {
				$this->rollBack();
				throw $failure;
			}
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
			for ( $attempt = 1; $attempt <= self::ATTEMPTS; $attempt++ ) {
				$this->connection->execute( 'START TRANSACTION' );
				$locked = $this->connection->value( "SELECT lock_key FROM {$this->table} WHERE lock_key = %s FOR UPDATE", array( $key ) );
				if ( null !== $locked ) {
					return;
				}
				$this->connection->execute( 'ROLLBACK' );
				$this->connection->execute( "INSERT IGNORE INTO {$this->table} (lock_key) VALUES (%s)", array( $key ) );
			}
		} catch ( QueryFailed $failure ) {
			$this->rollBack();
			if ( in_array( $failure->getCode(), array( self::LOCK_WAIT_TIMEOUT, self::DEADLOCK ), true ) ) {
				throw new MutexBusy( "Mutex {$key} is held by another process.", 0, $failure );
			}
			throw $failure;
		}
		throw new QueryFailed( "The row of mutex {$key} could not be created." );
	}

	// Runs on the way out of a failure: if the connection is gone too, the first failure is the one to report.
	private function rollBack(): void {
		try {
			$this->connection->execute( 'ROLLBACK' );
		} catch ( QueryFailed ) {
			return;
		}
	}

	private function limitWait(): ?string {
		$before = $this->connection->value( 'SELECT @@SESSION.innodb_lock_wait_timeout' );
		$this->connection->execute( 'SET SESSION innodb_lock_wait_timeout = %d', array( $this->waitSeconds ) );
		return $before;
	}

	private function restoreWait( ?string $before ): void {
		if ( null === $before || ! ctype_digit( $before ) ) {
			return;
		}
		try {
			$this->connection->execute( 'SET SESSION innodb_lock_wait_timeout = %d', array( (int) $before ) );
		} catch ( QueryFailed ) {
			return;
		}
	}
}
