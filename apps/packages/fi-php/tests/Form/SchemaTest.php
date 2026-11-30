<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Form;

use FreeIntelligence\Form\ErrorCode;
use FreeIntelligence\Form\Field;
use FreeIntelligence\Form\FieldType;
use FreeIntelligence\Form\Messages;
use FreeIntelligence\Form\Schema;
use PHPUnit\Framework\TestCase;

final class SchemaTest extends TestCase {

	private function contact(): Schema {
		return new Schema(
			array(
				new Field( 'name', 'Full name', required: true, maxLength: 20 ),
				new Field( 'email', 'Email', FieldType::Email, required: true ),
				new Field( 'phone', 'Phone (optional)', FieldType::Tel ),
				new Field( 'plan', 'Plan', FieldType::Select, options: array( 'plan-1' => 'Basic', 'plan-2' => 'Plus' ) ),
				new Field( 'message', 'Message', FieldType::Textarea, maxLength: 50 ),
				new Field( 'newsletter', 'Send me news', FieldType::Checkbox ),
			),
			honeypot: 'website',
			consent: 'privacy',
		);
	}

	private const VALID = array( 'name' => 'Ana', 'email' => 'ana@example.com', 'privacy' => '1' );

	public function test_a_valid_submission_returns_clean_values_for_every_field(): void {
		$read = $this->contact()->read( self::VALID + array( 'phone' => '33 1234 5678', 'plan' => 'plan-2', 'message' => "Hi\r\nthere", 'newsletter' => 'on' ) );
		$this->assertTrue( $read->isValid() );
		$this->assertSame( 'Ana', $read->text( 'name' ) );
		$this->assertSame( "Hi\nthere", $read->text( 'message' ) );
		$this->assertTrue( $read->checked( 'newsletter' ) );
		$this->assertSame( array( 'name', 'email', 'phone', 'plan', 'message', 'newsletter' ), array_keys( $read->values ) );
	}

	public function test_a_single_line_field_collapses_whitespace_and_line_breaks(): void {
		$read = $this->contact()->read( array( 'name' => "  Ana\n\t  Ruiz " ) + self::VALID );
		$this->assertSame( 'Ana Ruiz', $read->text( 'name' ) );
	}

	public function test_text_after_a_less_than_sign_is_kept(): void {
		$read = $this->contact()->read( self::VALID + array( 'message' => "My pressure is <90/60 and I feel dizzy.\nThanks <3" ) );
		$this->assertSame( "My pressure is <90/60 and I feel dizzy.\nThanks <3", $read->text( 'message' ) );
		$this->assertSame( 'Ana <b>R</b>', $this->contact()->read( array( 'name' => 'Ana <b>R</b>' ) + self::VALID )->text( 'name' ) );
	}

	public function test_control_characters_and_invalid_utf8_do_not_get_through(): void {
		$this->assertSame( 'Ana Ruiz', $this->contact()->read( array( 'name' => "Ana\x00\x07Ruiz" ) + self::VALID )->text( 'name' ) );
		$this->assertSame( ErrorCode::Missing, $this->contact()->read( array( 'name' => "Ana\xC3\x28" ) + self::VALID )->firstError()?->code );
	}

	public function test_a_filled_honeypot_rejects_everything(): void {
		$read = $this->contact()->read( self::VALID + array( 'website' => 'http://spam' ) );
		$this->assertSame( ErrorCode::Honeypot, $read->firstError()?->code );
		$this->assertSame( array(), $read->values );
	}

	public function test_missing_consent_is_an_error_on_the_consent_field(): void {
		$read = $this->contact()->read( array( 'name' => 'Ana', 'email' => 'ana@example.com' ) );
		$this->assertSame( ErrorCode::Consent, $read->firstError()?->code );
		$this->assertSame( 'privacy', $read->firstError()?->field );
	}

	/** @return array<string, array{array<string, string>, ErrorCode, string}> */
	public static function invalid(): array {
		return array(
			'required and empty'       => array( array( 'name' => '   ' ), ErrorCode::Missing, 'name' ),
			'longer than the maximum'  => array( array( 'name' => str_repeat( 'a', 21 ) ), ErrorCode::TooLong, 'name' ),
			'not an email'             => array( array( 'email' => 'ana@' ), ErrorCode::Email, 'email' ),
			'phone with too few digits' => array( array( 'phone' => '12-34' ), ErrorCode::Phone, 'phone' ),
			'option outside the list'  => array( array( 'plan' => 'plan-9' ), ErrorCode::Option, 'plan' ),
			'array where text belongs' => array( array( 'name' => array( 'x' ) ), ErrorCode::Missing, 'name' ),
		);
	}

	/** @param array<string, mixed> $override */
	#[\PHPUnit\Framework\Attributes\DataProvider( 'invalid' )]
	public function test_each_rule_reports_its_code_on_its_field( array $override, ErrorCode $code, string $field ): void {
		$read = $this->contact()->read( $override + self::VALID );
		$this->assertFalse( $read->isValid() );
		$this->assertSame( $code, $read->firstError()?->code );
		$this->assertSame( $field, $read->firstError()?->field );
	}

	public function test_an_optional_field_left_empty_is_not_validated(): void {
		$this->assertTrue( $this->contact()->read( self::VALID + array( 'phone' => '', 'plan' => '' ) )->isValid() );
	}

	public function test_messages_are_the_site_language_and_drop_the_label_hint(): void {
		$spanish = new Messages( array( 'missing' => 'Falta: {label}.', 'phone' => 'Escribe un teléfono de al menos {digits} dígitos.' ) );
		$schema  = new Schema( array( new Field( 'phone', 'Teléfono (opcional)', FieldType::Tel, required: true ) ) );
		$this->assertSame( 'Falta: Teléfono.', $schema->read( array(), $spanish )->firstError()?->message );
		$this->assertSame( 'Escribe un teléfono de al menos 10 dígitos.', $schema->read( array( 'phone' => '123' ), $spanish )->firstError()?->message );
	}

	public function test_an_unknown_message_key_is_refused(): void {
		$this->expectException( \InvalidArgumentException::class );
		new Messages( array( 'falta' => 'x' ) );
	}

	public function test_extras_are_the_filled_fields_outside_the_named_columns(): void {
		$read = $this->contact()->read( self::VALID + array( 'plan' => 'plan-1' ) );
		$this->assertSame( array( 'plan' => 'plan-1' ), $read->extras( array( 'name', 'email', 'phone', 'message' ) ) );
	}

	public function test_options_can_be_supplied_at_runtime(): void {
		$schema = ( new Schema( array( new Field( 'plan', 'Plan', FieldType::Select ) ) ) )->withOptions( 'plan', array( 'gold' => 'Gold' ) );
		$this->assertTrue( $schema->read( array( 'plan' => 'gold' ) )->isValid() );
		$this->assertSame( ErrorCode::Option, $schema->read( array( 'plan' => 'silver' ) )->firstError()?->code );
	}

	public function test_two_fields_cannot_share_a_name(): void {
		$this->expectException( \InvalidArgumentException::class );
		new Schema( array( new Field( 'name', 'A' ), new Field( 'name', 'B' ) ) );
	}

	public function test_a_field_cannot_take_the_honeypot_name(): void {
		$this->expectException( \InvalidArgumentException::class );
		new Schema( array( new Field( 'website', 'Site' ) ), honeypot: 'website' );
	}

	public function test_a_number_outside_its_range_is_rejected(): void {
		$schema = new Schema( array( new Field( 'quota', 'Quota', FieldType::Number, min: 0, max: 50 ) ) );
		$this->assertTrue( $schema->read( array( 'quota' => '50' ) )->isValid() );
		$this->assertTrue( $schema->read( array( 'quota' => '' ) )->isValid() );
		foreach ( array( '51', '-1', '3.5', 'abc' ) as $value ) {
			$error = $schema->read( array( 'quota' => $value ) )->firstError();
			$this->assertSame( ErrorCode::Range, $error?->code, $value );
			$this->assertSame( 'Quota: enter a whole number between 0 and 50.', $error->message );
		}
	}

	public function test_with_options_keeps_the_range(): void {
		$field = ( new Field( 'quota', 'Quota', FieldType::Number, min: 1, max: 9 ) )->withOptions( array() );
		$this->assertSame( array( 1, 9 ), array( $field->min, $field->max ) );
	}
}
