<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Security;

use FreeIntelligence\Security\SignedToken;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class SignedTokenTest extends TestCase {

	private const VECTORS = __DIR__ . '/../../../fi-core/contracts/signed-token-vectors.json';

	/** @return array<string, mixed> */
	private static function vectors(): array {
		$vectors = json_decode( (string) file_get_contents( self::VECTORS ), true, 512, JSON_THROW_ON_ERROR );
		self::assertIsArray( $vectors );
		return $vectors;
	}

	/** @return iterable<string, array{array<string, mixed>}> */
	public static function signCases(): iterable {
		foreach ( self::vectors()['sign'] as $case ) {
			yield $case['name'] => array( $case );
		}
	}

	/** @return iterable<string, array{array<string, mixed>}> */
	public static function verifyCases(): iterable {
		foreach ( self::vectors()['verify'] as $case ) {
			yield $case['name'] => array( $case );
		}
	}

	/** @param array<string, mixed> $c */
	#[DataProvider( 'signCases' )]
	public function test_signs_the_same_bytes_as_python( array $c ): void {
		$key = self::vectors()['key'];
		$this->assertSame( $c['token'], SignedToken::sign( $c['payload'], $key, $c['expires_at'], $c['purpose'] ?? null, $c['bind'] ?? '' ) );
		$verified = SignedToken::verify( $c['token'], $key, $c['purpose'] ?? null, $c['bind'] ?? '', 0 );
		$this->assertNotNull( $verified );
		$this->assertSame( $c['expires_at'], $verified['exp'] );
	}

	/** @param array<string, mixed> $c */
	#[DataProvider( 'verifyCases' )]
	public function test_verifies_as_python( array $c ): void {
		$verified = SignedToken::verify( $c['token'], self::vectors()['key'], $c['purpose'] ?? null, $c['bind'] ?? '', $c['now'] ?? null );
		$this->assertSame( $c['valid'], null !== $verified );
	}

	public function test_another_key_breaks_the_seal(): void {
		$token = SignedToken::sign( array( 'id' => 1 ), 'one', 2000000000 );
		$this->assertNull( SignedToken::verify( $token, 'two', null, '', 0 ) );
		$this->assertNull( SignedToken::verify( $token, '', null, '', 0 ) );
	}

	public function test_a_token_without_a_key_is_refused(): void {
		$this->expectException( \InvalidArgumentException::class );
		SignedToken::sign( array( 'id' => 1 ), '', 2000000000 );
	}
}
