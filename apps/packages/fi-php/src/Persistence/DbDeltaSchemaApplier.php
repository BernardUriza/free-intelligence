<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * WordPress's dbDelta(): it adds missing tables, columns and indexes, and never drops one. dbDelta() does
 * not say when a CREATE TABLE failed, so given a Connection this checks that every table is there afterwards.
 */
final class DbDeltaSchemaApplier implements SchemaApplier {

	private const CREATE_TABLE = '/^\s*CREATE\s+TABLE\s+([A-Za-z_][A-Za-z0-9_]*)/i';

	private readonly \Closure $dbDelta;

	/**
	 * @param (callable(list<string>): mixed)|null $dbDelta    WordPress's own dbDelta when left out.
	 * @param Connection|null                      $connection Pass it to have a table that was not created reported as a failure.
	 */
	public function __construct( ?callable $dbDelta = null, private readonly ?Connection $connection = null ) {
		$this->dbDelta = null === $dbDelta ? self::wordpress() : \Closure::fromCallable( $dbDelta );
	}

	public function apply( array $statements ): void {
		if ( array() === $statements ) {
			return;
		}
		( $this->dbDelta )( $statements );
		if ( null === $this->connection ) {
			return;
		}
		foreach ( $statements as $statement ) {
			$table = self::tableOf( $statement );
			if ( null !== $table && null === $this->connection->value( 'SHOW TABLES LIKE %s', array( $this->connection->escapeLike( $table ) ) ) ) {
				throw new QueryFailed( "dbDelta() ran but the table {$table} does not exist." );
			}
		}
	}

	/** The table a CREATE TABLE statement names; null for any other statement. */
	public static function tableOf( string $statement ): ?string {
		return 1 === preg_match( self::CREATE_TABLE, $statement, $found ) ? $found[1] : null;
	}

	private static function wordpress(): \Closure {
		if ( ! function_exists( 'dbDelta' ) && defined( 'ABSPATH' ) ) {
			$root = constant( 'ABSPATH' );
			if ( is_string( $root ) ) {
				require_once $root . 'wp-admin/includes/upgrade.php';
			}
		}
		return WordPressFunction::named( 'dbDelta' );
	}
}
