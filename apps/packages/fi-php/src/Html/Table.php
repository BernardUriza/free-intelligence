<?php
declare(strict_types=1);

namespace FreeIntelligence\Html;

/** A data table. Cell text is escaped; pass Html::raw() for a cell that carries markup. */
final class Table {

	/** @var list<string> */
	private array $rows = array();

	/**
	 * @param list<string>                        $columns    Header text per column.
	 * @param array<string, string|int|bool|null> $attributes Attributes of the table element.
	 */
	public function __construct(
		private readonly array $columns,
		private readonly array $attributes = array(),
	) {}

	/**
	 * @param list<string|Raw|array{0: string|Raw, 1: array<string, string|int|bool|null>}> $cells      A pair is content plus the attributes of its cell.
	 * @param array<string, string|int|bool|null>                                          $attributes Attributes of the row.
	 */
	public function row( array $cells, array $attributes = array() ): self {
		$html = '';
		foreach ( $cells as $cell ) {
			[ $content, $cellAttributes ] = is_array( $cell ) ? $cell : array( $cell, array() );
			$html                        .= Html::element( 'td', $cellAttributes, Html::content( $content ) );
		}
		$this->rows[] = Html::element( 'tr', $attributes, $html );
		return $this;
	}

	public function count(): int {
		return count( $this->rows );
	}

	public function render(): string {
		$head = '';
		foreach ( $this->columns as $column ) {
			$head .= Html::element( 'th', array( 'scope' => 'col' ), Html::escape( $column ) );
		}
		return Html::element(
			'table',
			$this->attributes,
			Html::element( 'thead', array(), Html::element( 'tr', array(), $head ) ) . Html::element( 'tbody', array(), implode( '', $this->rows ) )
		);
	}
}
