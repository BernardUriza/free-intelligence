<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** A write hit a PRIMARY or UNIQUE key that already holds the value: a domain outcome, such as a slot already taken. */
final class DuplicateKey extends QueryFailed {

	public const MYSQL_ERRNO = 1062;

	// MySQL and MariaDB say "Duplicate entry"; the SQLite driver WordPress Playground runs on says "UNIQUE constraint failed".
	private const MESSAGES = '/Duplicate entry|UNIQUE constraint failed/i';

	public static function matches( int $errno, string $message ): bool {
		return self::MYSQL_ERRNO === $errno || 1 === preg_match( self::MESSAGES, $message );
	}
}
