<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** A change that adds to the column's own value inside the statement: array( 'used' => new Increment() ). */
final class Increment {

	public function __construct( public readonly int $by = 1 ) {}
}
