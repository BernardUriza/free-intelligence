<?php
declare(strict_types=1);

namespace FreeIntelligence\Form;

/** One definition of a form: the renderer draws these fields and read() accepts exactly these names. */
final class Schema {

	/** @var array<string, Field> */
	private readonly array $fields;

	/**
	 * @param list<Field>  $fields
	 * @param string|null  $honeypot Name of a hidden input a person leaves empty; a filled one rejects the submission.
	 * @param string|null  $consent  Name of a checkbox that must be ticked.
	 */
	public function __construct(
		array $fields,
		public readonly ?string $honeypot = null,
		public readonly ?string $consent = null,
	) {
		$named = array();
		foreach ( $fields as $field ) {
			if ( isset( $named[ $field->name ] ) || in_array( $field->name, array( $honeypot, $consent ), true ) ) {
				throw new \InvalidArgumentException( "Duplicate field name: {$field->name}." );
			}
			$named[ $field->name ] = $field;
		}
		$this->fields = $named;
	}

	/** @return array<string, Field> */
	public function fields(): array {
		return $this->fields;
	}

	public function field( string $name ): ?Field {
		return $this->fields[ $name ] ?? null;
	}

	/** @param array<string, string> $options */
	public function withOptions( string $name, array $options ): self {
		$fields = $this->fields;
		if ( ! isset( $fields[ $name ] ) ) {
			throw new \InvalidArgumentException( "Unknown field: {$name}." );
		}
		$fields[ $name ] = $fields[ $name ]->withOptions( $options );
		return new self( array_values( $fields ), $this->honeypot, $this->consent );
	}

	/** @param array<string, mixed> $input The raw request, already unslashed. */
	public function read( array $input, ?Messages $messages = null ): Submission {
		$messages ??= new Messages();
		if ( null !== $this->honeypot && '' !== trim( self::scalar( $input[ $this->honeypot ] ?? '' ) ) ) {
			return new Submission( array(), array( new FieldError( ErrorCode::Honeypot, $messages->for( ErrorCode::Honeypot ) ) ) );
		}
		$values = array();
		$errors = array();
		if ( null !== $this->consent && empty( $input[ $this->consent ] ) ) {
			$errors[] = new FieldError( ErrorCode::Consent, $messages->for( ErrorCode::Consent ), $this->consent );
		}
		foreach ( $this->fields as $name => $field ) {
			if ( FieldType::Checkbox === $field->type ) {
				$values[ $name ] = ! empty( $input[ $name ] );
				if ( $field->required && ! $values[ $name ] ) {
					$errors[] = new FieldError( ErrorCode::Missing, $messages->for( ErrorCode::Missing, $field ), $name );
				}
				continue;
			}
			$raw             = self::scalar( $input[ $name ] ?? '' );
			$values[ $name ] = $field->type->isMultiline() ? Text::block( $raw ) : Text::line( $raw );
			$code            = self::check( $field, $values[ $name ] );
			if ( null !== $code ) {
				$errors[] = new FieldError( $code, $messages->for( $code, $field ), $name );
			}
		}
		return new Submission( $values, $errors );
	}

	private static function check( Field $field, string $value ): ?ErrorCode {
		if ( '' === $value ) {
			return $field->required ? ErrorCode::Missing : null;
		}
		if ( mb_strlen( $value ) > $field->maxLength ) {
			return ErrorCode::TooLong;
		}
		return match ( $field->type ) {
			FieldType::Email  => false === filter_var( $value, FILTER_VALIDATE_EMAIL ) ? ErrorCode::Email : null,
			FieldType::Tel    => strlen( Text::digits( $value ) ) < $field->minDigits ? ErrorCode::Phone : null,
			FieldType::Select => isset( $field->options[ $value ] ) ? null : ErrorCode::Option,
			FieldType::Number => self::inRange( $field, $value ) ? null : ErrorCode::Range,
			default           => null,
		};
	}

	private static function inRange( Field $field, string $value ): bool {
		if ( null === $field->min && null === $field->max ) {
			return true;
		}
		$number = filter_var( $value, FILTER_VALIDATE_INT );
		return false !== $number && ( null === $field->min || $number >= $field->min ) && ( null === $field->max || $number <= $field->max );
	}

	private static function scalar( mixed $value ): string {
		return is_scalar( $value ) ? (string) $value : '';
	}
}
