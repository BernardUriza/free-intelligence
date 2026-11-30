<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * Locks as rows: the PRIMARY KEY on lock_key is what lets only one process in. An expired row is deleted
 * just before the insert, so a lock whose holder died is taken over; a live one makes the insert clash.
 */
final class TableLockStore implements LockStore {

	public const KEY_LENGTH   = 64;
	public const OWNER_LENGTH = 32;

	private const FORMAT = 'Y-m-d H:i:s';

	private readonly string $table;

	/** @param string $table Without the site prefix; Connection::table() adds it. */
	public function __construct(
		private readonly Connection $connection,
		private readonly Clock $clock,
		string $table = 'locks',
	) {
		$this->table = $connection->table( $table );
	}

	/** The CREATE TABLE this store expects, ready for SchemaMigrator. */
	public function createStatement(): string {
		return "CREATE TABLE {$this->table} (
		lock_key varchar(" . self::KEY_LENGTH . ') NOT NULL,
		owner varchar(' . self::OWNER_LENGTH . ") NOT NULL,
		expires datetime NOT NULL,
		PRIMARY KEY  (lock_key)
		) {$this->connection->charsetCollate()};";
	}

	public function acquire( string $key, string $owner, int $ttlSeconds ): bool {
		self::check( $key, $owner );
		if ( $ttlSeconds < 1 ) {
			throw new \InvalidArgumentException( 'A lock must live at least one second.' );
		}
		$now = $this->now();
		$this->connection->execute( "DELETE FROM {$this->table} WHERE lock_key = %s AND expires < %s", array( $key, $now->format( self::FORMAT ) ) );
		try {
			$this->connection->insert(
				$this->table,
				array(
					'lock_key' => $key,
					'owner'    => $owner,
					'expires'  => $now->modify( "+{$ttlSeconds} seconds" )->format( self::FORMAT ),
				)
			);
		} catch ( DuplicateKey ) {
			return false;
		}
		return true;
	}

	public function release( string $key, string $owner ): void {
		self::check( $key, $owner );
		$this->connection->delete( $this->table, array( 'lock_key' => $key, 'owner' => $owner ) );
	}

	public function pruneExpired(): int {
		return $this->connection->execute( "DELETE FROM {$this->table} WHERE expires < %s", array( $this->now()->format( self::FORMAT ) ) );
	}

	private function now(): \DateTimeImmutable {
		return $this->clock->now()->setTimezone( new \DateTimeZone( 'UTC' ) );
	}

	private static function check( string $key, string $owner ): void {
		if ( '' === $key || strlen( $key ) > self::KEY_LENGTH ) {
			throw new \InvalidArgumentException( 'A lock key is 1 to ' . self::KEY_LENGTH . ' bytes.' );
		}
		if ( '' === $owner || strlen( $owner ) > self::OWNER_LENGTH ) {
			throw new \InvalidArgumentException( 'A lock owner is 1 to ' . self::OWNER_LENGTH . ' bytes.' );
		}
	}
}
