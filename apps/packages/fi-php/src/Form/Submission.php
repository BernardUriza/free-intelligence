<?php
declare(strict_types=1);

namespace FreeIntelligence\Form;

final class Submission {

	/**
	 * @param array<string, string|bool> $values Clean value per field name; checkboxes are booleans.
	 * @param list<FieldError>           $errors
	 */
	public function __construct(
		public readonly array $values,
		public readonly array $errors = array(),
	) {}

	public function isValid(): bool {
		return array() === $this->errors;
	}

	public function firstError(): ?FieldError {
		return $this->errors[0] ?? null;
	}

	public function text( string $name ): string {
		$value = $this->values[ $name ] ?? '';
		return is_string( $value ) ? $value : '';
	}

	public function checked( string $name ): bool {
		return true === ( $this->values[ $name ] ?? false );
	}

	/**
	 * @param list<string> $names
	 * @return array<string, string> Filled text values of every field NOT named, in schema order.
	 */
	public function extras( array $names ): array {
		$extras = array();
		foreach ( $this->values as $name => $value ) {
			if ( is_string( $value ) && '' !== $value && ! in_array( $name, $names, true ) ) {
				$extras[ $name ] = $value;
			}
		}
		return $extras;
	}
}
