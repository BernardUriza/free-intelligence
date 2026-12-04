<?php
declare(strict_types=1);

namespace FreeIntelligence\Appointment;

/**
 * Mirror of @free-intelligence/core appointment: a web booking is born pending and is confirmed or cancelled;
 * completed and cancelled are final; a mistaken no-show goes back to confirmed. Held to contracts/appointment.vectors.json.
 */
enum Status: string {

	case Pending   = 'pending';
	case Confirmed = 'confirmed';
	case Completed = 'completed';
	case Cancelled = 'cancelled';
	case NoShow    = 'no_show';

	/** @return list<self> */
	public function transitions(): array {
		return match ( $this ) {
			self::Pending   => array( self::Confirmed, self::Cancelled ),
			self::Confirmed => array( self::Completed, self::Cancelled, self::NoShow ),
			self::Completed, self::Cancelled => array(),
			self::NoShow    => array( self::Confirmed ),
		};
	}

	public function canTransition( self $to ): bool {
		return in_array( $to, $this->transitions(), true );
	}

	/**
	 * The statuses the front desk may set by hand. Confirming is the patient's act, and a no-show
	 * can only be recorded once the appointment has started.
	 *
	 * @return list<self>
	 */
	public static function deskTransitions( self $status, \DateTimeInterface $start, \DateTimeInterface $now ): array {
		return match ( $status ) {
			self::Pending   => array( self::Cancelled ),
			self::NoShow    => array( self::Confirmed ),
			self::Confirmed => $start <= $now
				? array( self::Completed, self::NoShow, self::Cancelled )
				: array( self::Completed, self::Cancelled ),
			self::Completed, self::Cancelled => array(),
		};
	}
}
