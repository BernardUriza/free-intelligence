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
	 * @param int|null              $min         Number only: smallest value accepted.
	 * @param int|null              $max         Number only: largest value accepted.
	 * @param array<string, string|int|bool|null> $attributes Extra attributes of the control: class, inputmode, aria-label.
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
		public readonly ?int $min = null,
		public readonly ?int $max = null,
		public readonly array $attributes = array(),
	) {
		if ( '' === $name ) {
			throw new \InvalidArgumentException( 'A field needs a name.' );
		}
	}

	/** @param array<string, string> $options */
	public function withOptions( array $options ): self {
		return new self( $this->name, $this->label, $this->type, $this->required, $this->maxLength, $this->autocomplete, $options, $this->emptyOption, $this->placeholder, $this->minDigits, $this->min, $this->max, $this->attributes );
	}
}
