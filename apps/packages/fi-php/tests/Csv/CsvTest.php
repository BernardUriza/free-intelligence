<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Csv;

use FreeIntelligence\Csv\Csv;
use PHPUnit\Framework\TestCase;

final class CsvTest extends TestCase {

	public function test_a_row_quotes_every_cell_and_ends_in_crlf(): void {
		$this->assertSame( "\"Ana\",\"3\",\"\"\r\n", Csv::row( array( 'Ana', 3, null ) ) );
	}

	public function test_quotes_inside_a_cell_are_doubled(): void {
		$this->assertSame( '"say ""hi"""', Csv::cell( 'say "hi"' ) );
	}

	public function test_a_cell_that_starts_like_a_formula_is_kept_as_text(): void {
		$this->assertSame( '"\'=SUM(A1)"', Csv::cell( '=SUM(A1)' ) );
		$this->assertSame( '"\'-1"', Csv::cell( '-1' ) );
		$this->assertSame( '"\'@cmd"', Csv::cell( '@cmd' ) );
		$this->assertSame( '"a=b"', Csv::cell( 'a=b' ) );
	}
}
