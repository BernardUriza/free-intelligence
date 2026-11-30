# fi-php

Small PHP building blocks with no dependencies and no framework. PHP 8.1+.

It's the PHP corner of Free Intelligence: the things a server-rendered site keeps rewriting by hand, done once.

## What's in it

| Namespace | What you get |
|---|---|
| `FreeIntelligence\Form` | One `Schema` that both draws a form's fields and reads its submission |
| `FreeIntelligence\Html` | Escaping and attribute rendering |
| `FreeIntelligence\Csv` | CSV rows that a spreadsheet won't run as formulas |
| `FreeIntelligence\Mail` | A `Reply-To` mailbox from a name a stranger typed, safe against header forging |

## Why one schema

A hand-written form names each field twice: once in the markup, once in the code that reads the request. Rename one side and the form still renders, still submits, and silently saves nothing. With a `Schema`, the renderer writes the names and `read()` accepts the same ones, so they can't drift.

## Forms

```php
use FreeIntelligence\Form\{Field, FieldType, Messages, Renderer, Schema};

$contact = new Schema(
    [
        new Field('name', 'Full name', required: true, maxLength: 120, autocomplete: 'name'),
        new Field('email', 'Email', FieldType::Email, required: true, maxLength: 190),
        new Field('phone', 'Phone (optional)', FieldType::Tel),
        new Field('plan', 'Plan', FieldType::Select, options: ['basic' => 'Basic', 'plus' => 'Plus'], emptyOption: 'Not sure yet'),
        new Field('message', 'Message', FieldType::Textarea, required: true, maxLength: 2000),
    ],
    honeypot: 'website',
    consent: 'privacy',
);
```

Draw it:

```php
$renderer = new Renderer(idPrefix: 'contact-', fieldClass: 'form__field');

echo $renderer->honeypot($contact, 'Website');
echo $renderer->fields($contact, $previousValues);
```

Read it:

```php
$submission = $contact->read($_POST);

if (! $submission->isValid()) {
    $error = $submission->firstError();   // ->code, ->field, ->message
}

$submission->text('email');
$submission->extras(['name', 'email', 'phone', 'message']);   // everything else that was filled in
```

`read()` collapses whitespace in single-line fields, keeps line breaks in textareas, drops control characters, and checks required, length, email, phone digits and select options. A filled honeypot rejects the whole submission.

It does **not** strip markup. Text is kept as typed, so "pressure <90/60 since Monday" survives whole; `strip_tags()` would cut it at the `<`. Escape when you print: `Html::escape()` here, `esc_html()` in WordPress. A password field never renders the value you pass it.

### Your language

Error messages default to English. Pass your own:

```php
$spanish = new Messages([
    'missing' => 'Falta: {label}.',
    'phone'   => 'Escribe un teléfono de al menos {digits} dígitos.',
]);

$contact->read($_POST, $spanish);
```

Keys are the `ErrorCode` values: `honeypot`, `consent`, `missing`, `too_long`, `email`, `phone`, `option`.

### Grouped settings

For a settings page that stores one array under one option name, give the renderer a name group:

```php
$renderer = new Renderer(idPrefix: 'pay-', nameGroup: 'shop_payments');
echo $renderer->control(new Field('secret', 'Webhook secret', FieldType::Password));
// <input type="password" ... name="shop_payments[secret]">
```

### Other layouts

The same schema draws a filter bar or a settings table:

```php
echo $renderer->inlineFields($filters, $_GET);        // <label>Status <select ...></label> ...
echo $renderer->tableRows($settings, $saved, $help);  // <tr><th><label></th><td>control + help</td></tr>
```

A number field can carry its range, and `read()` enforces it:

```php
new Field('seats', 'Seats', FieldType::Number, min: 0, max: 50);
```

Anything else the control needs goes in `attributes`: `new Field('opens', 'Opens', FieldType::Time, attributes: ['class' => 'small-text'])`.

## HTML

Build markup without writing tags. Plain strings are escaped; `Html::tag()` returns safe markup, so calls nest:

```php
use FreeIntelligence\Html\Html;
use FreeIntelligence\Html\Table;

echo Html::tag('p', ['class' => 'note'], 'Total: ', Html::tag('strong', [], $amount));
echo Html::items(['One', 'Two']);

$table = new Table(['Name', 'Plan'], ['class' => 'wide']);
$table->row([$name, $plan], ['data-member' => $id]);
echo $table->render();

echo Html::document('en', 'Receipt', Html::tag('main', [], $body));
```

Use `Html::raw()` only for markup that something else already made safe.

## CSV

```php
use FreeIntelligence\Csv\Csv;

echo Csv::BOM . Csv::row(['Date', 'Name', 'Amount']);
echo Csv::row([$date, $name, $amount]);
```

A cell that starts with `=`, `+`, `-` or `@` gets a leading apostrophe, so Excel shows it as text.

## Install

Releases are published to a read-only mirror, so point Composer at it and pin a version:

```json
{
    "repositories": [{ "type": "vcs", "url": "https://github.com/BernardUriza/fi-php" }],
    "require": { "free-intelligence/fi-php": "0.2.0" }
}
```

The source lives in the [Free Intelligence monorepo](https://github.com/BernardUriza/free-intelligence/tree/main/apps/packages/fi-php); open issues and pull requests there.

## Tests

```bash
composer install
composer test
```

## License

[PolyForm Noncommercial 1.0.0](LICENSE). Commercial licensing is available.
