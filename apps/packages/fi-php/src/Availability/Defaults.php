<?php
declare(strict_types=1);

namespace FreeIntelligence\Availability;

/**
 * Mirror of the constants of @free-intelligence/core availability/defaults.ts.
 *
 * @phpstan-import-type Rules from Validation
 */
final class Defaults {

	public const AVAILABILITY_VERSION = 1;

	/** @var Rules */
	public const RULES = array(
		'minSlotDuration'           => 15,
		'maxPatientsPerHour'        => 4,
		'bufferBetweenAppointments' => 5,
	);
}
