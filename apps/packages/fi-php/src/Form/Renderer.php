<?php
declare(strict_types=1);

namespace FreeIntelligence\Form;

use FreeIntelligence\Html\Html;

/** Draws the fields of a Schema. Every name it writes comes from the Field, so render and read cannot drift. */
final class Renderer {

	private const TEXTAREA_ROWS = 4;

	/**
	 * @param string      $idPrefix   Prepended to each control id, to keep ids unique on a page with several forms.
	 * @param string      $fieldClass Class of the wrapper that field() writes around label and control.
	 * @param string|null $nameGroup  When set, names are written as group[name], the shape of a grouped setting.
	 */
	public function __construct(
		private readonly string $idPrefix = '',
		private readonly string $fieldClass = 'fi-field',
		private readonly ?string $nameGroup = null,
	) {}

	public function id( Field $field ): string {
		return $this->idPrefix . $field->name;
	}

	public function name( Field $field ): string {
		return null === $this->nameGroup ? $field->name : "{$this->nameGroup}[{$field->name}]";
	}

	/** @param array<string, string|int|bool|null> $attributes Extra attributes for the control. */
	public function control( Field $field, string|bool $value = '', array $attributes = array() ): string {
		$common = array(
			'id'           => $this->id( $field ),
			'name'         => $this->name( $field ),
			'required'     => $field->required,
			'autocomplete' => $field->autocomplete,
			'placeholder'  => $field->placeholder,
		);
		$length     = array( 'maxlength' => $field->maxLength );
		$attributes = $attributes + $field->attributes;
		// A stored secret must never travel back into the page source.
		$text   = is_string( $value ) && FieldType::Password !== $field->type ? $value : '';
		return match ( $field->type ) {
			FieldType::Textarea => Html::element( 'textarea', $common + $length + array( 'rows' => self::TEXTAREA_ROWS ) + $attributes, Html::escape( $text ) ),
			FieldType::Select   => Html::element( 'select', array_diff_key( $common, array( 'placeholder' => 0 ) ) + $attributes, $this->options( $field, $text ) ),
			FieldType::Checkbox => Html::element( 'input', array( 'type' => 'checkbox', 'value' => '1', 'checked' => true === $value || '1' === $value ) + array_diff_key( $common, array( 'placeholder' => 0, 'autocomplete' => 0 ) ) + $attributes ),
			FieldType::Hidden   => Html::element( 'input', array( 'type' => 'hidden', 'name' => $this->name( $field ), 'value' => $text ) ),
			FieldType::Date,
			FieldType::Time     => Html::element( 'input', array( 'type' => $field->type->value, 'value' => $text ) + $common + $attributes ),
			FieldType::Number   => Html::element( 'input', array( 'type' => 'number', 'value' => $text, 'min' => $field->min, 'max' => $field->max ) + $common + $attributes ),
			default             => Html::element( 'input', array( 'type' => $field->type->value, 'value' => $text ) + $common + $length + $attributes ),
		};
	}

	public function label( Field $field ): string {
		return Html::element( 'label', array( 'for' => $this->id( $field ) ), Html::escape( $field->label ) );
	}

	public function field( Field $field, string|bool $value = '' ): string {
		return Html::element( 'p', array( 'class' => $this->fieldClass ), $this->label( $field ) . $this->control( $field, $value ) );
	}

	/** Label and control on one line, the control inside its label: the shape of a filter bar. */
	public function inline( Field $field, string|bool $value = '' ): string {
		return Html::element( 'label', array(), Html::escape( $field->label ) . ' ' . $this->control( $field, $value ) );
	}

	/** @param array<string, string|bool> $values Prefilled value per field name. */
	public function inlineFields( Schema $schema, array $values = array() ): string {
		$html = '';
		foreach ( $schema->fields() as $name => $field ) {
			$html .= FieldType::Hidden === $field->type ? $this->control( $field, $values[ $name ] ?? '' ) : $this->inline( $field, $values[ $name ] ?? '' );
		}
		return $html;
	}

	/** One table row per field, label in the heading cell: the shape of a settings form. */
	public function tableRow( Field $field, string|bool $value = '', string $help = '' ): string {
		$note = '' === $help ? '' : Html::element( 'p', array( 'class' => 'description' ), Html::escape( $help ) );
		return Html::element( 'tr', array(), Html::element( 'th', array( 'scope' => 'row' ), $this->label( $field ) ) . Html::element( 'td', array(), $this->control( $field, $value ) . $note ) );
	}

	/**
	 * @param array<string, string|bool> $values Prefilled value per field name.
	 * @param array<string, string>      $help   Help text per field name.
	 */
	public function tableRows( Schema $schema, array $values = array(), array $help = array() ): string {
		$html = '';
		foreach ( $schema->fields() as $name => $field ) {
			$html .= $this->tableRow( $field, $values[ $name ] ?? '', $help[ $name ] ?? '' );
		}
		return $html;
	}

	/** @param array<string, string|bool> $values Prefilled value per field name. */
	public function fields( Schema $schema, array $values = array() ): string {
		$html = '';
		foreach ( $schema->fields() as $name => $field ) {
			$html .= $this->field( $field, $values[ $name ] ?? '' );
		}
		return $html;
	}

	/** The trap input for Schema::$honeypot: off-screen for people, visible to a bot that fills every field. */
	public function honeypot( Schema $schema, string $label, string $class = 'fi-honeypot' ): string {
		if ( null === $schema->honeypot ) {
			return '';
		}
		$input = Html::element( 'input', array( 'type' => 'text', 'name' => $schema->honeypot, 'tabindex' => '-1', 'autocomplete' => 'off' ) );
		return Html::element( 'div', array( 'class' => $class, 'aria-hidden' => 'true' ), Html::element( 'label', array(), Html::escape( $label ) . ' ' . $input ) );
	}

	private function options( Field $field, string $chosen ): string {
		$html = null === $field->emptyOption ? '' : Html::element( 'option', array( 'value' => '' ), Html::escape( $field->emptyOption ) );
		foreach ( $field->options as $value => $text ) {
			$value = (string) $value;
			$html .= Html::element( 'option', array( 'value' => $value, 'selected' => $value === $chosen ), Html::escape( $text ) );
		}
		return $html;
	}
}
