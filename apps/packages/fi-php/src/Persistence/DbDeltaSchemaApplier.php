<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/** WordPress's dbDelta(): it adds missing tables, columns and indexes, and never drops one. */
final class DbDeltaSchemaApplier implements SchemaApplier {

	/** @var callable(list<string>): mixed */
	private $dbDelta;

	/** @param (callable(list<string>): mixed)|null $dbDelta WordPress's own dbDelta when left out. */
	public function __construct( ?callable $dbDelta = null ) {
		$this->dbDelta = $dbDelta ?? self::wordpress();
	}

	public function apply( array $statements ): void {
		if ( array() !== $statements ) {
			( $this->dbDelta )( $statements );
		}
	}

	private static function wordpress(): callable {
		if ( ! function_exists( 'dbDelta' ) && defined( 'ABSPATH' ) ) {
			require_once constant( 'ABSPATH' ) . 'wp-admin/includes/upgrade.php';
		}
		if ( ! function_exists( 'dbDelta' ) ) {
			throw new \LogicException( 'dbDelta() is not available outside WordPress; pass a callable.' );
		}
		return 'dbDelta';
	}
}
