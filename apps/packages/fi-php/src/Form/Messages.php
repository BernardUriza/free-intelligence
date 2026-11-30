<?php
declare(strict_types=1);

namespace FreeIntelligence\Form;

/** The sentences a person reads. Defaults are English; a site passes its own language. */
final class Messages {

	private const DEFAULTS = array(
		'honeypot' => 'Invalid request.',
		'consent'  => 'Accept the terms to send your details.',
		'missing'  => 'Missing: {label}.',
		'too_long' => '{label}: at most {max} characters.',
		'email'    => 'Enter a valid email address.',
		'phone'    => 'Enter a phone number with at least {digits} digits.',
		'option'   => '{label}: choose an option from the list.',
		'range'    => '{label}: enter a whole number between {min} and {max}.',
	);

	/** @var array<string, string> */
	private readonly array $templates;

	/** @param array<string, string> $templates Keyed by ErrorCode value; placeholders {label}, {max}, {digits}, {min}. */
	public function __construct( array $templates = array() ) {
		$unknown = array_diff_key( $templates, self::DEFAULTS );
		if ( $unknown ) {
			throw new \InvalidArgumentException( 'Unknown message keys: ' . implode( ', ', array_keys( $unknown ) ) );
		}
		$this->templates = $templates + self::DEFAULTS;
	}

	public function for( ErrorCode $code, ?Field $field = null ): string {
		return strtr(
			$this->templates[ $code->value ],
			array(
				'{label}'  => $field ? self::bareLabel( $field->label ) : '',
				'{max}'    => $field ? (string) ( ErrorCode::Range === $code ? $field->max : $field->maxLength ) : '',
				'{min}'    => $field ? (string) $field->min : '',
				'{digits}' => $field ? (string) $field->minDigits : '',
			)
		);
	}

	/** A label without its trailing parenthetical hint: "Phone (optional)" reads as "Phone". */
	public static function bareLabel( string $label ): string {
		return (string) preg_replace( '/\s*\([^)]*\)$/u', '', $label );
	}
}
