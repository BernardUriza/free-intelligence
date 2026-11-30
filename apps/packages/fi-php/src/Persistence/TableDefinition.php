<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence;

/**
 * A table's columns and keys, written out as the CREATE TABLE that dbDelta() reads: one column per line,
 * lowercase types, KEY for indexes. Always InnoDB, so its rows take part in transactions.
 *
 * Every column follows one shape. Not nullable: "type NOT NULL" plus "DEFAULT 'x'" when it has one.
 * Nullable: "type DEFAULT 'x'" when it has a default, "type DEFAULT NULL" when it has none.
 * Defaults are always quoted, numbers included: dbDelta() only compares a default it finds in quotes.
 */
final class TableDefinition {

	private const IDENTIFIER = '/^[A-Za-z_][A-Za-z0-9_]*$/';

	// Letters, digits, spaces and what an email, a URL or a code carries. No quote, backslash, comma,
	// semicolon, parenthesis or control character can get in: those are what end or split a definition.
	private const DEFAULT = '/^[A-Za-z0-9 _@.:\/+\-]*$/';

	/** @var array<string, string> Column name to its definition, in the order declared. */
	private array $columns = array();

	/** @var list<string> */
	private array $primary = array();

	/** @var array<string, array{unique: bool, columns: list<string>}> */
	private array $keys = array();

	public function __construct(
		private readonly string $table,
		private readonly string $charsetCollate,
	) {}

	/** An auto-increment id, which is also the primary key. */
	public function id( string $name = 'id' ): self {
		$this->add( $name, 'bigint(20) unsigned NOT NULL AUTO_INCREMENT' );
		return $this->primary( $name );
	}

	public function bigint( string $name, ?int $default = null, bool $nullable = false ): self {
		return $this->column( $name, 'bigint(20) unsigned', null === $default ? null : (string) $default, $nullable );
	}

	public function smallint( string $name, ?int $default = null, bool $nullable = false ): self {
		return $this->column( $name, 'smallint(5) unsigned', null === $default ? null : (string) $default, $nullable );
	}

	/** A nullable boolean still starts at its default; NULL is a third state the code sets on purpose. */
	public function boolean( string $name, bool $default, bool $nullable = false ): self {
		return $this->column( $name, 'tinyint(1)', $default ? '1' : '0', $nullable );
	}

	public function string( string $name, int $length, ?string $default = null, bool $nullable = false ): self {
		return $this->column( $name, 'varchar(' . self::length( $length, 65535 ) . ')', $default, $nullable );
	}

	public function char( string $name, int $length, ?string $default = null, bool $nullable = false ): self {
		return $this->column( $name, 'char(' . self::length( $length, 255 ) . ')', $default, $nullable );
	}

	public function decimal( string $name, int $precision, int $scale, bool $nullable = false ): self {
		if ( $precision < 1 || $precision > 65 || $scale < 0 || $scale > $precision ) {
			throw new \InvalidArgumentException( "decimal({$precision},{$scale}) is not a valid size." );
		}
		return $this->column( $name, "decimal({$precision},{$scale})", null, $nullable );
	}

	public function date( string $name, bool $nullable = false ): self {
		return $this->column( $name, 'date', null, $nullable );
	}

	public function datetime( string $name, bool $nullable = false ): self {
		return $this->column( $name, 'datetime', null, $nullable );
	}

	/** Text takes no default in MySQL other than NULL, so this is the one type without one. */
	public function text( string $name, bool $nullable = false ): self {
		return $this->column( $name, 'text', null, $nullable );
	}

	public function primary( string ...$columns ): self {
		if ( array() === $columns ) {
			throw new \InvalidArgumentException( 'A primary key needs at least one column.' );
		}
		$this->primary = array_values( array_map( array( self::class, 'name' ), $columns ) );
		return $this;
	}

	/** @param list<string> $columns */
	public function unique( string $name, array $columns ): self {
		return $this->key( $name, $columns, true );
	}

	/** @param list<string> $columns */
	public function index( string $name, array $columns ): self {
		return $this->key( $name, $columns, false );
	}

	public function statement(): string {
		if ( array() === $this->columns || array() === $this->primary ) {
			throw new \LogicException( "Table {$this->table} needs columns and a primary key." );
		}
		$this->known( 'The primary key', $this->primary );
		$lines = array();
		foreach ( $this->columns as $name => $definition ) {
			$lines[] = "{$name} {$definition}";
		}
		// dbDelta() wants two spaces between PRIMARY KEY and its columns.
		$lines[] = 'PRIMARY KEY  (' . implode( ',', $this->primary ) . ')';
		foreach ( $this->keys as $name => $key ) {
			$this->known( "Key {$name}", $key['columns'] );
			$lines[] = ( $key['unique'] ? 'UNIQUE KEY ' : 'KEY ' ) . "{$name} (" . implode( ',', $key['columns'] ) . ')';
		}
		return "CREATE TABLE {$this->table} (\n\t" . implode( ",\n\t", $lines ) . "\n) ENGINE=InnoDB {$this->charsetCollate};";
	}

	private function column( string $name, string $type, ?string $default, bool $nullable ): self {
		$value = null === $default ? null : self::quoted( $default );
		$this->add(
			$name,
			$type . match ( true ) {
				$nullable && null === $value => ' DEFAULT NULL',
				$nullable                    => " DEFAULT {$value}",
				null === $value              => ' NOT NULL',
				default                      => " NOT NULL DEFAULT {$value}",
			}
		);
		return $this;
	}

	private function add( string $name, string $definition ): void {
		$name = self::name( $name );
		if ( isset( $this->columns[ $name ] ) ) {
			throw new \InvalidArgumentException( "Column {$name} is declared twice." );
		}
		$this->columns[ $name ] = $definition;
	}

	/** @param list<string> $columns */
	private function key( string $name, array $columns, bool $unique ): self {
		$name = self::name( $name );
		if ( array() === $columns ) {
			throw new \InvalidArgumentException( "Key {$name} needs at least one column." );
		}
		if ( isset( $this->keys[ $name ] ) ) {
			throw new \InvalidArgumentException( "Key {$name} is declared twice." );
		}
		$this->keys[ $name ] = array( 'unique' => $unique, 'columns' => array_map( array( self::class, 'name' ), $columns ) );
		return $this;
	}

	/** @param list<string> $columns */
	private function known( string $what, array $columns ): void {
		$missing = array_diff( $columns, array_keys( $this->columns ) );
		if ( array() !== $missing ) {
			throw new \LogicException( "{$what} of {$this->table} names columns the table does not have: " . implode( ', ', $missing ) . '.' );
		}
	}

	private static function quoted( string $default ): string {
		if ( 1 !== preg_match( self::DEFAULT, $default ) ) {
			throw new \InvalidArgumentException( "A default takes letters, digits, spaces and _ @ . : / + - only; got: {$default}" );
		}
		return "'{$default}'";
	}

	private static function length( int $length, int $max ): int {
		if ( $length < 1 || $length > $max ) {
			throw new \InvalidArgumentException( "A length goes from 1 to {$max}; got {$length}." );
		}
		return $length;
	}

	private static function name( string $name ): string {
		if ( 1 !== preg_match( self::IDENTIFIER, $name ) ) {
			throw new \InvalidArgumentException( "Not a valid name: {$name}" );
		}
		return $name;
	}
}
