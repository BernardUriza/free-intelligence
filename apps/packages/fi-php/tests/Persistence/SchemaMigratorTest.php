<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Persistence;

use FreeIntelligence\Persistence\DbDeltaSchemaApplier;
use FreeIntelligence\Persistence\MemoryVersionStore;
use FreeIntelligence\Persistence\OptionVersionStore;
use FreeIntelligence\Persistence\SchemaMigrator;
use FreeIntelligence\Persistence\QueryFailed;
use FreeIntelligence\Persistence\Testing\RecordingConnection;
use FreeIntelligence\Persistence\WordPressFunction;
use PHPUnit\Framework\TestCase;

final class SchemaMigratorTest extends TestCase {

	/** @var list<list<string>> */
	private array $applied = array();

	private MemoryVersionStore $versions;

	private function migrator(): SchemaMigrator {
		$applier = new DbDeltaSchemaApplier(
			function ( array $statements ): array {
				$this->applied[] = $statements;
				return array();
			}
		);
		return ( new SchemaMigrator( $applier, $this->versions ) )
			->register( 'agenda', '2', array( 'CREATE TABLE wp_appointments (id int)', 'CREATE TABLE wp_locks (lock_key varchar(64))' ) )
			->register( 'forms', '1', array( 'CREATE TABLE wp_forms (id int)' ) );
	}

	protected function setUp(): void {
		$this->versions = new MemoryVersionStore();
	}

	public function test_a_fresh_site_applies_every_module_and_records_its_version(): void {
		$this->assertSame( array( 'agenda', 'forms' ), $this->migrator()->migrate() );
		$this->assertCount( 2, $this->applied );
		$this->assertSame( array( 'agenda' => '2', 'forms' => '1' ), $this->versions->all() );
	}

	public function test_a_second_run_applies_nothing(): void {
		$this->migrator()->migrate();
		$this->applied = array();
		$this->assertSame( array(), $this->migrator()->migrate() );
		$this->assertSame( array(), $this->applied );
	}

	public function test_only_the_module_whose_version_changed_is_applied(): void {
		$this->versions = new MemoryVersionStore( array( 'agenda' => '1', 'forms' => '1' ) );
		$migrator       = $this->migrator();
		$this->assertSame( array( 'agenda' ), $migrator->pending() );
		$migrator->migrate();
		$this->assertSame( array( array( 'CREATE TABLE wp_appointments (id int)', 'CREATE TABLE wp_locks (lock_key varchar(64))' ) ), $this->applied );
		$this->assertSame( '2', $this->versions->get( 'agenda' ) );
	}

	public function test_a_failed_apply_leaves_the_version_unrecorded(): void {
		$migrator = ( new SchemaMigrator(
			new DbDeltaSchemaApplier(
				function (): void {
					throw new \RuntimeException( 'dbDelta failed' );
				}
			),
			$this->versions
		) )->register( 'agenda', '2', array( 'CREATE TABLE t (id int)' ) );
		try {
			$migrator->migrate();
			$this->fail( 'The failure must surface.' );
		} catch ( \RuntimeException ) {
			$this->assertNull( $this->versions->get( 'agenda' ) );
		}
	}

	public function test_a_module_registers_once_with_a_name_and_version(): void {
		$migrator = new SchemaMigrator( new DbDeltaSchemaApplier( fn() => null ), $this->versions );
		$migrator->register( 'agenda', '1', array() );
		try {
			$migrator->register( 'agenda', '2', array() );
			$this->fail( 'A second registration must be refused.' );
		} catch ( \InvalidArgumentException ) {
			$this->expectException( \InvalidArgumentException::class );
			$migrator->register( 'forms', '', array() );
		}
	}

	public function test_an_empty_module_skips_dbdelta_but_records_its_version(): void {
		$called   = false;
		$migrator = ( new SchemaMigrator(
			new DbDeltaSchemaApplier(
				function () use ( &$called ): void {
					$called = true;
				}
			),
			$this->versions
		) )->register( 'flags', '1', array() );
		$migrator->migrate();
		$this->assertFalse( $called );
		$this->assertSame( '1', $this->versions->get( 'flags' ) );
	}

	public function test_without_wordpress_dbdelta_must_be_passed_in(): void {
		$this->expectException( \LogicException::class );
		new DbDeltaSchemaApplier();
	}

	public function test_option_versions_keep_the_option_names_a_site_already_has(): void {
		$options = array( 'fercea_schema_version' => '2' );
		$store   = new OptionVersionStore(
			array( 'agenda' => 'fercea_schema_version', 'forms' => 'fercea_forms_schema' ),
			fn( string $name, mixed $fallback ): mixed => $options[ $name ] ?? $fallback,
			function ( string $name, string $value ) use ( &$options ): bool {
				$options[ $name ] = $value;
				return true;
			}
		);
		$this->assertSame( '2', $store->get( 'agenda' ) );
		$this->assertNull( $store->get( 'forms' ) );
		$store->set( 'forms', '1' );
		$this->assertSame( '1', $options['fercea_forms_schema'] );
		$this->assertSame( 'memberships_schema_version', $store->option( 'memberships' ) );
	}

	public function test_a_statement_that_is_not_sql_text_is_refused_at_registration(): void {
		$migrator = new SchemaMigrator( new DbDeltaSchemaApplier( fn() => null ), $this->versions );
		foreach ( array( array( '' ), array( "  \n" ), array( 7 ), array( null ) ) as $statements ) {
			try {
				$migrator->register( 'agenda', '1', $statements );
				$this->fail( 'A statement that is not SQL text must be refused.' );
			} catch ( \InvalidArgumentException $refusal ) {
				$this->assertSame( 'Module agenda registered a statement that is not SQL text.', $refusal->getMessage() );
			}
		}
		$this->assertSame( array(), $migrator->pending(), 'A refused module is not left half registered.' );
	}

	public function test_statements_keyed_by_name_are_applied_as_a_list(): void {
		$this->migrator();
		$migrator = ( new SchemaMigrator(
			new DbDeltaSchemaApplier(
				function ( array $statements ): void {
					$this->applied[] = $statements;
				}
			),
			$this->versions
		) )->register( 'agenda', '1', array( 'appointments' => 'CREATE TABLE wp_a (id int)' ) );
		$migrator->migrate();
		$this->assertSame( array( array( 'CREATE TABLE wp_a (id int)' ) ), $this->applied );
	}

	public function test_given_a_connection_a_table_dbdelta_did_not_create_is_a_failure(): void {
		$db      = ( new RecordingConnection() )->reply( 'wp_a', null );
		$applier = new DbDeltaSchemaApplier( fn() => array(), $db );
		$migrator = ( new SchemaMigrator( $applier, $this->versions ) )
			->register( 'agenda', '1', array( 'CREATE TABLE wp_a (id int)', "create table  wp_b_c (\n\tid int\n)" ) );
		try {
			$migrator->migrate();
			$this->fail( 'A missing table must surface.' );
		} catch ( QueryFailed $failure ) {
			$this->assertSame( 'dbDelta() ran but the table wp_b_c does not exist.', $failure->getMessage() );
		}
		$this->assertNull( $this->versions->get( 'agenda' ), 'The version stays unrecorded, so the next run tries again.' );
		$this->assertSame( array( 'SHOW TABLES LIKE %s', 'SHOW TABLES LIKE %s' ), $db->statements() );
		$this->assertSame( array( 'wp\\_b\\_c' ), $db->calls()[1]['params'] ?? null, 'An underscore must not match any character.' );
	}

	public function test_the_table_of_a_statement(): void {
		$this->assertSame( 'wp_fercea_payments', DbDeltaSchemaApplier::tableOf( "CREATE TABLE wp_fercea_payments (\n\tid int\n)" ) );
		$this->assertNull( DbDeltaSchemaApplier::tableOf( 'ALTER TABLE wp_t ADD x int' ) );
		$this->assertNull( DbDeltaSchemaApplier::tableOf( 'CREATE TABLE `wp t` (id int)' ) );
	}

	public function test_an_option_wordpress_does_not_have_reads_as_no_version(): void {
		$stored = array( 'a_schema_version' => false, 'b_schema_version' => 3, 'c_schema_version' => array( '1' ), 'd_schema_version' => '' );
		$store  = new OptionVersionStore( array(), fn( string $name, mixed $fallback ): mixed => $stored[ $name ] ?? $fallback, fn() => true );
		$this->assertNull( $store->get( 'a' ) );
		$this->assertSame( '3', $store->get( 'b' ) );
		$this->assertNull( $store->get( 'c' ) );
		$this->assertSame( '', $store->get( 'd' ) );
		$this->assertNull( $store->get( 'never_written' ) );
		$this->expectExceptionMessage( 'A module needs a name.' );
		$store->option( '' );
	}

	public function test_without_wordpress_the_option_functions_must_be_passed_in(): void {
		$this->expectExceptionMessage( 'get_option() is not available outside WordPress; pass a callable.' );
		new OptionVersionStore();
	}

	public function test_a_wordpress_function_is_taken_by_name_only_when_it_exists(): void {
		$this->assertSame( 3, WordPressFunction::named( 'strlen' )( 'abc' ) );
		$this->expectException( \LogicException::class );
		WordPressFunction::named( 'fi_php_no_such_function' );
	}
}
