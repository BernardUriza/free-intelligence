<?php
declare(strict_types=1);

namespace FreeIntelligence\Persistence\Testing;

use FreeIntelligence\Persistence\Connection;

/**
 * A Connection for unit tests: it records every call and answers from a queue you fill with reply().
 * A queued Throwable is thrown instead. With the queue empty, reads find nothing and writes touch 0 rows.
 */
final class RecordingConnection implements Connection {

	/** @var list<array{method: string, sql?: string, params?: list<scalar>, table?: string, data?: array<string, scalar|null>, where?: array<string, scalar|null>}> */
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
		array_push( $this->replies, ...$replies );
		return $this;
	}

	/** @return list<array{method: string, sql?: string, params?: list<scalar>, table?: string, data?: array<string, scalar|null>, where?: array<string, scalar|null>}> */
	public function calls(): array {
		return $this->calls;
	}

	/** @return list<string> The SQL of every query call, in order. */
	public function statements(): array {
		return array_values( array_map( fn( array $call ): string => $call['sql'], array_filter( $this->calls, fn( array $call ): bool => isset( $call['sql'] ) ) ) );
	}

	public function table( string $name ): string {
		return $this->prefix . $name;
	}

	public function row( string $sql, array $params = array() ): ?array {
		return $this->answer( array( 'method' => 'row', 'sql' => $sql, 'params' => $params ), null );
	}

	public function rows( string $sql, array $params = array() ): array {
		return $this->answer( array( 'method' => 'rows', 'sql' => $sql, 'params' => $params ), array() );
	}

	public function column( string $sql, array $params = array() ): array {
		return $this->answer( array( 'method' => 'column', 'sql' => $sql, 'params' => $params ), array() );
	}

	public function value( string $sql, array $params = array() ): ?string {
		return $this->answer( array( 'method' => 'value', 'sql' => $sql, 'params' => $params ), null );
	}

	public function execute( string $sql, array $params = array() ): int {
		return $this->answer( array( 'method' => 'execute', 'sql' => $sql, 'params' => $params ), 0 );
	}

	public function insert( string $table, array $data ): int {
		return $this->answer( array( 'method' => 'insert', 'table' => $table, 'data' => $data ), null ) ?? $this->nextId++;
	}

	public function update( string $table, array $data, array $where ): int {
		return $this->answer( array( 'method' => 'update', 'table' => $table, 'data' => $data, 'where' => $where ), 0 );
	}

	public function delete( string $table, array $where ): int {
		return $this->answer( array( 'method' => 'delete', 'table' => $table, 'where' => $where ), 0 );
	}

	public function escapeLike( string $text ): string {
		return addcslashes( $text, '_%\\' );
	}

	public function charsetCollate(): string {
		return $this->charsetCollate;
	}

	public function lastError(): string {
		return '';
	}

	/** @param array{method: string, sql?: string, params?: list<scalar>, table?: string, data?: array<string, scalar|null>, where?: array<string, scalar|null>} $call */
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
