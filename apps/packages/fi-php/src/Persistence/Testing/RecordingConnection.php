<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence\Testing;

use FreeIntelligence\Persistence\Connection;
use FreeIntelligence\Persistence\Rows;

/**
 * A Connection for unit tests: it records every call and answers from a queue you fill with reply().
 * A queued Throwable is thrown instead. With the queue empty, reads find nothing and writes touch 0 rows.
 * An answer goes through the same typing as a real driver's, so a test sees what production would.
 */
final class RecordingConnection implements Connection {

	/** @var list<array{method: string, sql?: string, params?: list<int|float|string>, table?: string, data?: array<string, scalar|null>}> */
	private array $calls = array();

	/** @var list<mixed> */
	private array $replies = array();

	private int $nextId = 1;

	public function __construct(
		private readonly string $prefix = 'wp_',
		private readonly string $charsetCollate = 'DEFAULT CHARACTER SET utf8mb4',
	) {}

	/** Queues answers for the next calls, in order, whatever their method. */
	public function reply( mixed ...$replies ): self {
		array_push( $this->replies, ...array_values( $replies ) );
		return $this;
	}

	/** @return list<array{method: string, sql?: string, params?: list<int|float|string>, table?: string, data?: array<string, scalar|null>}> */
	public function calls(): array {
		return $this->calls;
	}

	/** @return list<string> The SQL of every query call, in order. */
	public function statements(): array {
		$statements = array();
		foreach ( $this->calls as $call ) {
			if ( isset( $call['sql'] ) ) {
				$statements[] = $call['sql'];
			}
		}
		return $statements;
	}

	public function table( string $name ): string {
		return $this->prefix . $name;
	}

	public function row( string $sql, array $params = array() ): ?array {
		return Rows::row( $this->answer( array( 'method' => 'row', 'sql' => $sql, 'params' => $params ), null ) );
	}

	public function rows( string $sql, array $params = array() ): array {
		return Rows::rows( $this->answer( array( 'method' => 'rows', 'sql' => $sql, 'params' => $params ), array() ) );
	}

	public function column( string $sql, array $params = array() ): array {
		return Rows::column( $this->answer( array( 'method' => 'column', 'sql' => $sql, 'params' => $params ), array() ) );
	}

	public function value( string $sql, array $params = array() ): ?string {
		return Rows::value( $this->answer( array( 'method' => 'value', 'sql' => $sql, 'params' => $params ), null ) );
	}

	public function execute( string $sql, array $params = array() ): int {
		return Rows::count( $this->answer( array( 'method' => 'execute', 'sql' => $sql, 'params' => $params ), 0 ) );
	}

	public function insert( string $table, array $data ): int {
		$answer = $this->answer( array( 'method' => 'insert', 'table' => $table, 'data' => $data ), null );
		return null === $answer ? $this->nextId++ : Rows::count( $answer );
	}

	public function escapeLike( string $text ): string {
		return addcslashes( $text, '_%\\' );
	}

	public function charsetCollate(): string {
		return $this->charsetCollate;
	}

	/** @param array{method: string, sql?: string, params?: list<int|float|string>, table?: string, data?: array<string, scalar|null>} $call */
	private function answer( array $call, mixed $default ): mixed {
		$this->calls[] = $call;
		if ( array() === $this->replies ) {
			return $default;
		}
		$reply = array_shift( $this->replies );
		if ( $reply instanceof \Throwable ) {
			throw $reply;
		}
		return $reply;
	}
}
