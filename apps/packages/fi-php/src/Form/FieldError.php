<?php
declare(strict_types=1);

namespace FreeIntelligence\Form;

final class FieldError {

	public function __construct(
		public readonly ErrorCode $code,
		public readonly string $message,
		public readonly ?string $field = null,
	) {}
}
