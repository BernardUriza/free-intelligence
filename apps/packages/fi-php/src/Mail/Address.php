<?php
declare(strict_types=1);

namespace FreeIntelligence\Mail;

final class Address {

	/**
	 * A mailbox for a header such as Reply-To, from a name a stranger typed.
	 *
	 * @param string $email Already validated by the caller.
	 * @return string `"Name" <email>`, or the bare email when no usable name is left.
	 */
	public static function format( string $name, string $email ): string {
		$name = (string) preg_replace( '/[\x00-\x1F\x7F"<>\\\\]+/u', ' ', $name );
		$name = trim( (string) preg_replace( '/\s+/u', ' ', $name ) );
		return '' === $name ? $email : sprintf( '"%s" <%s>', $name, $email );
	}
}
