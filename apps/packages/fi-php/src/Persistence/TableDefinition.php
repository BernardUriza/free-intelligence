<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * A table's columns and keys, written out as the CREATE TABLE that dbDelta() reads: one column per line,
 * lowercase types, KEY for indexes. Always InnoDB, so its rows take part in transactions.
 */
final class TableDefinition {

	private const IDENTIFIER = '/^[A-Za-z_][A-Za-z0-9_]*$/';
	private const DEFAULT    = '/^[A-Za-z0-9_ -]*$/';

	/** @var list<string> */
	private array $columns = array();

	/** @var list<string> */
	private array $primary = array();

	/** @var list<string> */
	private array $keys = array();

	public function __construct(
		private readonly string $table,
		private readonly string $charsetCollate,
	) {}

	/** An auto-increment id, which is also the primary key. */
	public function id( string $name = 'id' ): self {
		$this->columns[] = self::name( $name ) . ' bigint(20) unsigned NOT NULL AUTO_INCREMENT';
		return $this->primary( $name );
	}

	public function bigint( string $name, ?int $default = null, bool $nullable = false ): self {
		return $this->column( $name, 'bigint(20) unsigned', null === $default ? null : (string) $default, $nullable );
	}

	public function smallint( string $name, ?int $default = null ): self {
		return $this->column( $name, 'smallint(5) unsigned', null === $default ? null : (string) $default, false );
	}

	public function boolean( string $name, bool $default, bool $nullable = false ): self {
		$this->columns[] = self::name( $name ) . ' tinyint(1)' . ( $nullable ? '' : ' NOT NULL' ) . ' DEFAULT ' . (int) $default;
		return $this;
	}

	public function string( string $name, int $length, ?string $default = null ): self {
		return $this->column( $name, "varchar({$length})", null === $default ? null : self::quoted( $default ), false );
	}

	public function char( string $name, int $length, ?string $default = null ): self {
		return $this->column( $name, "char({$length})", null === $default ? null : self::quoted( $default ), false );
	}

	public function decimal( string $name, int $precision, int $scale ): self {
		return $this->column( $name, "decimal({$precision},{$scale})", null, false );
	}

	public function date( string $name ): self {
		return $this->column( $name, 'date', null, false );
	}

	public function datetime( string $name, bool $nullable = false ): self {
		return $this->column( $name, 'datetime', null, $nullable );
	}

	/** Text has no default in MySQL, so a nullable one is declared NULL instead of DEFAULT NULL. */
	public function text( string $name, bool $nullable = false ): self {
		$this->columns[] = self::name( $name ) . ' text ' . ( $nullable ? 'NULL' : 'NOT NULL' );
		return $this;
	}

	public function primary( string ...$columns ): self {
		$this->primary = array_map( array( self::class, 'name' ), array_values( $columns ) );
		return $this;
	}

	/** @param list<string> $columns */
	public function unique( string $name, array $columns ): self {
		$this->keys[] = 'UNIQUE KEY ' . self::name( $name ) . ' (' . self::names( $columns ) . ')';
		return $this;
	}

	/** @param list<string> $columns */
	public function index( string $name, array $columns ): self {
		$this->keys[] = 'KEY ' . self::name( $name ) . ' (' . self::names( $columns ) . ')';
		return $this;
	}

	public function statement(): string {
		if ( array() === $this->columns || array() === $this->primary ) {
			throw new \LogicException( "Table {$this->table} needs columns and a primary key." );
		}
		// dbDelta() wants two spaces between PRIMARY KEY and its columns.
		$lines = array_merge( $this->columns, array( 'PRIMARY KEY  (' . implode( ',', $this->primary ) . ')' ), $this->keys );
		return "CREATE TABLE {$this->table} (\n\t" . implode( ",\n\t", $lines ) . "\n) ENGINE=InnoDB {$this->charsetCollate};";
	}

	private function column( string $name, string $type, ?string $default, bool $nullable ): self {
		$this->columns[] = self::name( $name ) . " {$type}" . match ( true ) {
			$nullable         => ' DEFAULT NULL',
			null === $default => ' NOT NULL',
			default           => " NOT NULL DEFAULT {$default}",
		};
		return $this;
	}

	private static function quoted( string $default ): string {
		if ( 1 !== preg_match( self::DEFAULT, $default ) ) {
			throw new \InvalidArgumentException( "A default is letters, digits, spaces, _ and -; got {$default}." );
		}
		return "'{$default}'";
	}

	/** @param list<string> $columns */
	private static function names( array $columns ): string {
		if ( array() === $columns ) {
			throw new \InvalidArgumentException( 'A key needs at least one column.' );
		}
		return implode( ',', array_map( array( self::class, 'name' ), $columns ) );
	}

	private static function name( string $name ): string {
		if ( 1 !== preg_match( self::IDENTIFIER, $name ) ) {
			throw new \InvalidArgumentException( "Not a valid name: {$name}" );
		}
		return $name;
	}
}
