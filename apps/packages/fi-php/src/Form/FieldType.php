<?php
declare(strict_types=1);

namespace FreeIntelligence\Form;

enum FieldType: string {
	case Text     = 'text';
	case Email    = 'email';
	case Tel      = 'tel';
	case Textarea = 'textarea';
	case Select   = 'select';
	case Date     = 'date';
	case Time     = 'time';
	case Search   = 'search';
	case Password = 'password';
	case Number   = 'number';
	case Checkbox = 'checkbox';
	case Hidden   = 'hidden';

	public function isMultiline(): bool {
		return self::Textarea === $this;
	}
}
