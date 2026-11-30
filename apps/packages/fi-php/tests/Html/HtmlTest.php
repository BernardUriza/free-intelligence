<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Html;

use FreeIntelligence\Html\Html;
use FreeIntelligence\Html\Table;
use PHPUnit\Framework\TestCase;

final class HtmlTest extends TestCase {

	public function test_it_draws_headers_rows_and_attributes(): void {
		$table = new Table( array( 'Name', 'Plan' ), array( 'id' => 'members', 'class' => 'wide' ) );
		$table->row( array( 'Ana', 'Plus' ), array( 'data-member' => 7 ) );
		$this->assertSame(
			'<table id="members" class="wide"><thead><tr><th scope="col">Name</th><th scope="col">Plan</th></tr></thead>'
			. '<tbody><tr data-member="7"><td>Ana</td><td>Plus</td></tr></tbody></table>',
			$table->render()
		);
	}

	public function test_cell_text_is_escaped_and_raw_markup_is_kept(): void {
		$table = new Table( array( 'A <b>', 'B' ) );
		$table->row( array( '<script>x</script>', Html::raw( '<a href="/x">open</a>' ) ) );
		$html = $table->render();
		$this->assertStringContainsString( '<th scope="col">A &lt;b&gt;</th>', $html );
		$this->assertStringContainsString( '<td>&lt;script&gt;x&lt;/script&gt;</td>', $html );
		$this->assertStringContainsString( '<td><a href="/x">open</a></td>', $html );
	}

	public function test_a_cell_can_carry_its_own_attributes(): void {
		$table = new Table( array( 'Status' ) );
		$table->row( array( array( 'Active', array( 'data-status' => 'active' ) ) ) );
		$this->assertStringContainsString( '<td data-status="active">Active</td>', $table->render() );
		$this->assertSame( 1, $table->count() );
	}

	public function test_content_escapes_strings_and_passes_raw_parts(): void {
		$this->assertSame( 'a &lt; b <br>', Html::content( 'a < b ', Html::raw( '<br>' ) ) );
	}

	public function test_tag_escapes_text_children_and_nests_without_double_escaping(): void {
		$html = Html::tag( 'p', array( 'class' => 'note' ), 'a < b ', Html::tag( 'strong', array(), 'R&D' ) );
		$this->assertSame( '<p class="note">a &lt; b <strong>R&amp;D</strong></p>', (string) $html );
	}

	public function test_items_draws_one_list_item_each(): void {
		$this->assertSame( '<ol class="x"><li>one &amp; two</li><li><b>three</b></li></ol>', (string) Html::items( array( 'one & two', Html::raw( '<b>three</b>' ) ), 'ol', array( 'class' => 'x' ) ) );
	}

	public function test_document_wraps_head_and_body(): void {
		$this->assertSame(
			'<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>A &amp; B</title><meta name="robots" content="noindex"></head><body class="page"><h1>Hi</h1></body></html>',
			Html::document( 'es-MX', 'A & B', Html::tag( 'h1', array(), 'Hi' ), Html::raw( '<meta name="robots" content="noindex">' ), array( 'class' => 'page' ) )
		);
	}
}
