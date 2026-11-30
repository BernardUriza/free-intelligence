<?php
declare(strict_types=1);

namespace FreeIntelligence\Html;

/** Markup that is already safe to print. Builders escape plain strings and pass a Raw through untouched. */
final class Raw implements \Stringable {

	public function __construct( public readonly string $html ) {}

	public function __toString(): string {
		return $this->html;
	}
}
