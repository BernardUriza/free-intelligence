<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** Another process held the lock for the whole wait; nothing was written. */
final class MutexBusy extends \RuntimeException {
}
