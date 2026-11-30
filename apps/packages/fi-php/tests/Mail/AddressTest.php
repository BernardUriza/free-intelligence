<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Mail;

use FreeIntelligence\Mail\Address;
use PHPUnit\Framework\TestCase;

final class AddressTest extends TestCase {

	public function test_a_plain_name_is_quoted_in_front_of_the_address(): void {
		$this->assertSame( '"Ana Pérez" <ana@example.com>', Address::format( 'Ana Pérez', 'ana@example.com' ) );
	}

	public function test_a_name_cannot_close_the_mailbox_or_start_another_header(): void {
		$forged = Address::format( "Eve <eve@evil.test>\r\nBcc: all@example.com", 'real@example.com' );
		$this->assertSame( '"Eve eve@evil.test Bcc: all@example.com" <real@example.com>', $forged );
		$this->assertSame( 1, substr_count( $forged, '<' ) );
	}

	public function test_quotes_and_backslashes_leave_the_name(): void {
		$this->assertSame( '"Ana la Jefa" <a@b.co>', Address::format( 'Ana "la\\ Jefa"', 'a@b.co' ) );
	}

	public function test_without_a_usable_name_the_address_stands_alone(): void {
		$this->assertSame( 'a@b.co', Address::format( ' <> ', 'a@b.co' ) );
	}
}
