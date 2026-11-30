<?php
declare(strict_types=1);

namespace FreeIntelligence\Form;

enum ErrorCode: string {
	case Honeypot = 'honeypot';
	case Consent  = 'consent';
	case Missing  = 'missing';
	case TooLong  = 'too_long';
	case Email    = 'email';
	case Phone    = 'phone';
	case Option   = 'option';
	case Range    = 'range';
}
