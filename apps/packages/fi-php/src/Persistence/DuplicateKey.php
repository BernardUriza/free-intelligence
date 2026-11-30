<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** A write hit a PRIMARY or UNIQUE key that already holds the value: a domain outcome, such as a slot already taken. */
final class DuplicateKey extends QueryFailed {

	public const MYSQL_ERRNO = 1062;

	public static function matches( int $errno, string $message ): bool {
		return self::MYSQL_ERRNO === $errno || 1 === preg_match( '/Duplicate entry/i', $message );
	}
}
