<?php
declare(strict_types=1);

namespace FreeIntelligence\Tests\Form;

use FreeIntelligence\Form\Field;
use FreeIntelligence\Form\FieldType;
use FreeIntelligence\Form\Renderer;
use FreeIntelligence\Form\Schema;
use PHPUnit\Framework\TestCase;

final class RendererTest extends TestCase {

	public function test_an_input_carries_id_name_length_and_flags(): void {
		$field = new Field( 'email', 'Email', FieldType::Email, required: true, maxLength: 190, autocomplete: 'email' );
		$this->assertSame(
			'<input type="email" value="" id="ff-email" name="email" required autocomplete="email" maxlength="190">',
			( new Renderer( 'ff-' ) )->control( $field )
		);
	}

	public function test_values_and_labels_are_escaped(): void {
		$renderer = new Renderer();
		$field    = new Field( 'name', 'Name <script>' );
		$this->assertStringContainsString( 'value="&quot;&gt;&lt;img src=x&gt;"', $renderer->control( $field, '"><img src=x>' ) );
		$this->assertSame( '<label for="name">Name &lt;script&gt;</label>', $renderer->label( $field ) );
		$this->assertStringContainsString( '>&lt;/textarea&gt;</textarea>', $renderer->control( new Field( 'message', 'M', FieldType::Textarea ), '</textarea>' ) );
	}

	public function test_a_select_marks_the_chosen_option_and_leads_with_the_empty_one(): void {
		$field = new Field( 'plan', 'Plan', FieldType::Select, options: array( 'a' => 'Basic', 'b' => 'Plus' ), emptyOption: 'Not sure yet' );
		$this->assertSame(
			'<select id="plan" name="plan"><option value="">Not sure yet</option><option value="a">Basic</option><option value="b" selected>Plus</option></select>',
			( new Renderer() )->control( $field, 'b' )
		);
	}

	public function test_numeric_option_keys_still_match_the_chosen_value(): void {
		$field = new Field( 'doctor', 'Doctor', FieldType::Select, options: array( '7' => 'Dr. A', '12' => 'Dr. B' ) );
		$this->assertStringContainsString( '<option value="12" selected>', ( new Renderer() )->control( $field, '12' ) );
	}

	public function test_a_checkbox_is_checked_from_a_boolean(): void {
		$field = new Field( 'privacy', 'Accept', FieldType::Checkbox, required: true );
		$this->assertSame( '<input type="checkbox" value="1" checked id="privacy" name="privacy" required>', ( new Renderer() )->control( $field, true ) );
		$this->assertStringNotContainsString( 'checked', ( new Renderer() )->control( $field, false ) );
	}

	public function test_a_name_group_writes_the_shape_of_a_grouped_setting(): void {
		$renderer = new Renderer( 'fp-', 'row', 'fercea_payments' );
		$control  = $renderer->control( new Field( 'mp_secret', 'Secret', FieldType::Password ), '', array( 'class' => 'regular-text' ) );
		$this->assertStringContainsString( 'name="fercea_payments[mp_secret]"', $control );
		$this->assertStringContainsString( 'id="fp-mp_secret"', $control );
		$this->assertStringContainsString( 'class="regular-text"', $control );
	}

	public function test_every_name_a_form_renders_is_a_name_the_schema_reads(): void {
		$schema = new Schema(
			array( new Field( 'name', 'Name', required: true ), new Field( 'plan', 'Plan', FieldType::Select, options: array( 'a' => 'A' ) ), new Field( 'message', 'Message', FieldType::Textarea ) ),
			honeypot: 'website',
		);
		$html = ( new Renderer() )->honeypot( $schema, 'Website' ) . ( new Renderer() )->fields( $schema );
		preg_match_all( '/ name="([^"]+)"/', $html, $found );
		$this->assertSame( array( 'website', 'name', 'plan', 'message' ), $found[1] );
		$this->assertSame( array( 'name', 'plan', 'message' ), array_keys( $schema->read( array( 'name' => 'Ana' ) )->values ) );
	}

	public function test_fields_prefill_and_wrap_each_control_with_its_label(): void {
		$schema = new Schema( array( new Field( 'name', 'Name' ) ) );
		$this->assertSame(
			'<p class="form__field"><label for="c-name">Name</label><input type="text" value="Ana" id="c-name" name="name" maxlength="255"></p>',
			( new Renderer( 'c-', 'form__field' ) )->fields( $schema, array( 'name' => 'Ana' ) )
		);
	}

	public function test_a_password_field_never_renders_the_value_it_is_given(): void {
		$control = ( new Renderer() )->control( new Field( 'secret', 'Secret', FieldType::Password ), 'APP_USR-stored-secret' );
		$this->assertStringNotContainsString( 'APP_USR', $control );
		$this->assertStringContainsString( 'type="password" value=""', $control );
	}

	public function test_no_honeypot_markup_without_a_honeypot(): void {
		$this->assertSame( '', ( new Renderer() )->honeypot( new Schema( array() ), 'Website' ) );
	}

	public function test_an_inline_field_wraps_the_control_in_its_label(): void {
		$field = new Field( 'search', 'Search', FieldType::Search, placeholder: 'Email or name' );
		$this->assertSame(
			'<label>Search <input type="search" value="ana" id="search" name="search" placeholder="Email or name" maxlength="255"></label>',
			( new Renderer() )->inline( $field, 'ana' )
		);
	}

	public function test_inline_fields_keep_hidden_inputs_bare(): void {
		$schema = new Schema( array( new Field( 'page', 'Page', FieldType::Hidden ), new Field( 'until', 'Until', FieldType::Date ) ) );
		$this->assertSame(
			'<input type="hidden" name="page" value="members"><label>Until <input type="date" value="" id="until" name="until"></label>',
			( new Renderer() )->inlineFields( $schema, array( 'page' => 'members' ) )
		);
	}

	public function test_a_table_row_puts_the_label_in_the_heading_cell_with_its_help(): void {
		$field = new Field( 'quota', 'Quota', FieldType::Number, min: 0, max: 50 );
		$this->assertSame(
			'<tr><th scope="row"><label for="s-quota">Quota</label></th><td><input type="number" value="3" min="0" max="50" id="s-quota" name="quota"><p class="description">Per &lt;year&gt;.</p></td></tr>',
			( new Renderer( 's-' ) )->tableRow( $field, '3', 'Per <year>.' )
		);
	}

	public function test_a_field_carries_its_own_attributes_into_every_shape(): void {
		$field = new Field( 'opens', 'Opens', FieldType::Time, attributes: array( 'class' => 'small-text', 'aria-label' => 'Monday, opens' ) );
		$this->assertSame( '<input type="time" value="09:00" id="opens" name="opens" class="small-text" aria-label="Monday, opens">', ( new Renderer() )->control( $field, '09:00' ) );
		$this->assertStringContainsString( 'class="small-text"', ( new Renderer() )->tableRow( $field ) );
	}
}
