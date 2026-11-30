<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

interface Clock {

	public function now(): \DateTimeImmutable;
}
