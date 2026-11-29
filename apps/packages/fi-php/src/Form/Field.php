<?php
declare(strict_types=1);

namespace FreeIntelligence\Form;

final class Field {

	public const DEFAULT_MAX_LENGTH = 255;
	public const DEFAULT_MIN_DIGITS = 10;

	/**
	 * @param array<string, string> $options     Select only: submitted value => visible text.
	 * @param string|null           $emptyOption Select only: text of the leading option with an empty value.
	 * @param int                   $minDigits   Tel only: fewest digits a filled value may carry.
	 */
	public function __construct(
		public readonly string $name,
		public readonly string $label,
		public readonly FieldType $type = FieldType::Text,
		public readonly bool $required = false,
		public readonly int $maxLength = self::DEFAULT_MAX_LENGTH,
		public readonly ?string $autocomplete = null,
		public readonly array $options = array(),
		public readonly ?string $emptyOption = null,
		public readonly ?string $placeholder = null,
		public readonly int $minDigits = self::DEFAULT_MIN_DIGITS,
	) {
		if ( '' === $name ) {
			throw new \InvalidArgumentException( 'A field needs a name.' );
		}
	}

	/** @param array<string, string> $options */
	public function withOptions( array $options ): self {
		return new self( $this->name, $this->label, $this->type, $this->required, $this->maxLength, $this->autocomplete, $options, $this->emptyOption, $this->placeholder, $this->minDigits );
	}
}
