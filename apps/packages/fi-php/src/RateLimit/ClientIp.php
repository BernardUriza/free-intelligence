<?php
declare(strict_types=1);

namespace FreeIntelligence\RateLimit;

/** The address a request came from, as the server saw it; forwarded headers are never trusted. */
final class ClientIp {

	/** @param array<mixed> $server $_SERVER or its equivalent. */
	public static function fromServer( array $server ): string {
		$address = $server['REMOTE_ADDR'] ?? null;
		if ( ! is_string( $address ) ) {
			return 'unknown';
		}
		return false !== filter_var( $address, FILTER_VALIDATE_IP ) ? $address : 'unknown';
	}
}
