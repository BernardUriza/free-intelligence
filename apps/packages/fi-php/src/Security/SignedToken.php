<?php
declare(strict_types=1);

namespace FreeIntelligence\Security;

/**
 * A JSON payload, its expiry and purpose, sealed with HMAC-SHA256 as `<base64url(json)>.<hex hmac>`.
 * Byte for byte the tokens of fi_core.signed_token; both are held to fi-core's contracts/signed-token-vectors.json.
 */
final class SignedToken {

	private const EXPIRES = 'exp';

	private const PURPOSE = 'pur';

	private const JSON = JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_LINE_TERMINATORS | JSON_PRESERVE_ZERO_FRACTION;

	/**
	 * Seals $payload until $expiresAt (epoch seconds) for $purpose; $bind is mixed into the MAC without travelling.
	 *
	 * @param array<string, mixed> $payload
	 */
	public static function sign( array $payload, string $key, int $expiresAt, ?string $purpose = null, string $bind = '' ): string {
		if ( '' === $key ) {
			throw new \InvalidArgumentException( 'a signed token needs a key' );
		}
		$sealed                  = $payload;
		$sealed[ self::EXPIRES ] = $expiresAt;
		if ( null !== $purpose ) {
			$sealed[ self::PURPOSE ] = $purpose;
		}
		$body = self::encode( json_encode( $sealed, self::JSON ) );
		return $body . '.' . self::mac( $key, $body, $bind );
	}

	/**
	 * The payload, with exp and pur, if the seal holds, the purpose matches and it has not expired; null otherwise.
	 * $now = 0 checks the seal alone.
	 *
	 * @return array<string, mixed>|null
	 */
	public static function verify( string $token, string $key, ?string $purpose = null, string $bind = '', ?int $now = null ): ?array {
		if ( '' === $key || 1 !== substr_count( $token, '.' ) ) {
			return null;
		}
		[ $body, $mac ] = explode( '.', $token );
		if ( ! hash_equals( self::mac( $key, $body, $bind ), $mac ) ) {
			return null;
		}
		$json = base64_decode( strtr( $body, '-_', '+/' ), true );
		if ( false === $json || ! json_decode( $json ) instanceof \stdClass ) {
			return null;
		}
		$payload = json_decode( $json, true );
		if ( ! is_array( $payload ) || ( $payload[ self::PURPOSE ] ?? null ) !== $purpose ) {
			return null;
		}
		$expires = $payload[ self::EXPIRES ] ?? null;
		if ( ! is_int( $expires ) || $expires < ( $now ?? time() ) ) {
			return null;
		}
		$verified = array();
		foreach ( $payload as $name => $value ) {
			$verified[ (string) $name ] = $value;
		}
		return $verified;
	}

	private static function mac( string $key, string $body, string $bind ): string {
		return hash_hmac( 'sha256', '' === $bind ? $body : "{$body}|{$bind}", $key );
	}

	private static function encode( string $raw ): string {
		return rtrim( strtr( base64_encode( $raw ), '+/', '-_' ), '=' );
	}
}
