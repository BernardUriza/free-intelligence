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
| `FreeIntelligence\Persistence` | One database seam, table gateways, a transactional mutex and a schema migrator, with explicit SQL |
| `FreeIntelligence\Availability` | A doctor's weekly hours, exceptions and bookable slots, held to the same vectors as `@free-intelligence/core` |
| `FreeIntelligence\Membership` | Membership terms: renewals that chain, days left, status |
| `FreeIntelligence\Appointment` | An appointment's status and the moves the front desk may make |
| `FreeIntelligence\Security` | Signed tokens, byte-compatible with Python's `fi_core.signed_token` |
| `FreeIntelligence\RateLimit` | A per-key counter over a time window, on WordPress transients or in memory |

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

## Persistence

Code that reaches for `global $wpdb` everywhere can't be tested without MySQL and can't tell "the slot is taken" from "the database is down". Here `$wpdb` lives in exactly one class, `WpdbConnection`, and everything else talks to the `Connection` interface. There's no ORM: no lazy loading, no change tracking, no relations. A repository says what it wants and `TableGateway` writes the SQL, so no SQL text lives in your code.

```php
use FreeIntelligence\Persistence\{Condition, DuplicateKey, Increment, TableGateway, WpdbConnection};

$db           = new WpdbConnection($GLOBALS['wpdb']);
$appointments = new TableGateway($db, 'shop_appointments');   // wp_shop_appointments

$appointments->find(42);                                       // a row as an array, or null
$appointments->findBy(['email' => $email, 'cancelled' => null], ['start' => 'DESC'], 50);
```

A criterion keyed by column is equality: `null` becomes `IS NULL` and a list becomes `IN (...)`. Anything else is a `Condition`, added without a key:

```php
$appointments->findBy([
    'status' => 'confirmed',
    Condition::gt('start', $from),                             // also gte, lt, lte, ne
    Condition::lte('start', $to),
    Condition::notNull('reminder'),
    Condition::columns('used', '<', 'included'),               // one column against another
    Condition::contains(['name', 'email'], $search),           // LIKE in any of them, wildcards escaped
], ['start' => 'ASC'], 100);
```

Reads come in the shapes you actually need:

```php
$appointments->select(['start', 'end'], $criteria);            // only these columns
$appointments->pluck('id', $criteria, ['end' => 'ASC']);       // one column, as a list
$appointments->distinct('plan', [Condition::ne('plan', '')]);
$appointments->exists($criteria);                              // true or false
$appointments->max('end', $criteria);
```

Every write is one statement, so a guard in the criteria holds when two requests arrive at once. `update()` and `delete()` answer how many rows they touched and refuse to run without criteria:

```php
$claimed  = 1 === $payments->update(['status' => 'approved'], ['reference' => $ref, Condition::ne('status', 'approved')]);
$deducted = 1 === $memberships->update(['used' => new Increment()], ['id' => $id, Condition::columns('used', '<', 'included')]);
$states->upsert(['doctor_id' => 4, 'attempt' => $now, 'error' => $error], ['attempt', 'error']);
$states->replace($wholeRow);                                   // must name its primary key
$accesses->delete([Condition::lt('expires', $cutoff)]);
```

`upsert()` changes only the columns you name and keeps the rest of the row, its id included. `replace()` deletes the row and writes yours, so a column you leave out goes back to its default. Whatever the driver hands over, a row reaches you as strings and nulls.

"No later row for the same email" is a `NOT EXISTS` that ties the inner row to the one being selected:

```php
$renewed = $memberships->notExists([Condition::outer('email', '=', 'email'), Condition::outer('start', '>', 'end')]);
$memberships->findBy(['cancelled' => null, Condition::lte('end', $limit), $renewed]);
```

Every failure throws a `QueryFailed`. A write that hits a unique index throws `DuplicateKey`, so a unique key can do the booking check for you:

```php
try {
    $id = $appointments->insert($row);
} catch (DuplicateKey) {
    return 'That slot was just taken.';
}
```

Want entities instead of arrays? Implement `Hydrator` (`hydrate(array $row): object`, `extract(object $entity): array`) and run rows through it. Your entities don't extend anything.

### Locks

`RowMutex` runs your work while holding a named lock. It locks one row per key with `SELECT … FOR UPDATE` inside a transaction, so the database lets go on commit, on rollback and when the connection dies. There's no expiry for a slow holder to outlive:

```php
use FreeIntelligence\Persistence\{MutexBusy, RowMutex};

$mutex = new RowMutex($db, 'shop_mutexes');   // waits up to 5 seconds by default

try {
    $id = $mutex->hold('doctor-3', function () use ($appointments, $row) {
        // check the overlap, then insert: nobody else is in here for doctor-3
        return $appointments->insert($row);
    });
} catch (MutexBusy) {
    // someone else held it for the whole wait; nothing was written
}
```

The work runs inside the transaction: if it throws, everything it wrote is rolled back and the exception reaches you. Keep it to database work, and don't nest one `hold()` inside another. `createStatement()` gives you the table's `CREATE TABLE`, on InnoDB, because row locks need it.

### Schema

Describe a table and it writes the `CREATE TABLE` that `dbDelta()` reads, always on InnoDB. Defaults are always quoted, numbers too, because `dbDelta()` only compares a default it finds in quotes; a nullable column says `DEFAULT NULL` unless you give it a default:

```php
$sql = $appointments->definition()
    ->id()
    ->bigint('doctor_id')
    ->datetime('start')
    ->boolean('active', true, nullable: true)
    ->string('status', 20, 'confirmed')
    ->datetime('reminder', nullable: true)
    ->unique('doctor_active_start', ['doctor_id', 'start', 'active'])
    ->index('start', ['start'])
    ->statement();
```

Each module registers its tables under a version. `migrate()` runs `dbDelta()` only for the modules whose version changed, then records the new version:

```php
use FreeIntelligence\Persistence\{DbDeltaSchemaApplier, OptionVersionStore, SchemaMigrator};

$migrator = new SchemaMigrator(
    new DbDeltaSchemaApplier(),
    new OptionVersionStore(['agenda' => 'shop_schema_version'])   // keep the option a site already has
);
$migrator
    ->register('agenda', '3', [$sql, $mutex->createStatement()])
    ->register('forms', '1', [$formsTable])
    ->migrate();
```

A module without a named option is stored as `<module>_schema_version`.

`dbDelta()` doesn't tell you when a `CREATE TABLE` failed. Pass the connection as the second argument, `new DbDeltaSchemaApplier(null, $db)`, and a table that isn't there afterwards throws `QueryFailed`, so the version stays unrecorded and the next run tries again.

### Testing without a database

`Testing\RecordingConnection` ships with the package, so your own repositories can be tested without MySQL. It records every call, and it answers from a queue you fill. If you queue an exception, it gets thrown:

```php
use FreeIntelligence\Persistence\Testing\RecordingConnection;

$db = (new RecordingConnection())->reply(1);
(new PaymentRepository($db))->claimApproval('R1', 'mp-9');
$db->statements();   // the SQL it sent
$db->calls();        // with params, tables and data
```

A queued answer is typed the way a real driver's is: every value of a row comes back as a string or `null`, whatever you queued.

`FixedClock`, `MemoryVersionStore` and `Testing\MemoryMutex` are its companions for time, schema versions and locks. `SystemClock` and `FixedClock::at()` read in UTC unless you hand them a zone.

## Availability, memberships and appointments

These are ports, not designs. The TypeScript package `@free-intelligence/core` owns the rules; each class here is one of its files and each static method carries its function's name, with arrays where core has objects. The vectors in `free-intelligence-core/contracts/` run against both, so the PHP can't drift from the source:

```php
use FreeIntelligence\Availability\{Slots, Validation};
use FreeIntelligence\Membership\Term;
use FreeIntelligence\Appointment\Status;

$errors = Validation::validateAvailability($availability);   // same errors, same Spanish messages as core
if (!Validation::hasBlockingErrors($errors)) {
    $slots = Slots::generateSlots($availability, ['from' => '2026-12-07', 'to' => '2026-12-13', 'appointments' => $taken]);
}

Term::membershipTerm(12, $today, $currentEnd);   // ['start' => ..., 'end' => ...], chained to the current end
Status::from($row['status'])->canTransition(Status::Completed);
```

| Class | Core file |
|---|---|
| `Availability\Time` | `availability/time.ts`: `timeToMinutes`, `isValidDate`, `addDays`, `daysBetween`, `dayOfWeek`… |
| `Availability\Intervals` | `availability/intervals.ts`: `mergeIntervals`, `subtractInterval`, `complementIntervals`, `findConflict`… |
| `Availability\Validation` | `availability/validation.ts`: `validateAvailability`, `hasBlockingErrors`, `findGaps`, `slotsOverlap` |
| `Availability\Day` | `availability/day.ts`: `hoursForDate`, `resolveDayWindows`, `resolveDay`, `applyBreak`, `isSchedulable` |
| `Availability\Slots` | `availability/slots.ts`: `generateSlots`, `toLocalMinutes`, `fromLocalMinutes`, `slotDuration`… |
| `Membership\Term` | `membership/term.ts`: `addMonths`, `membershipTerm`, `daysRemaining`, `membershipStatus`, `isRenewalNoticeDue` |
| `Appointment\Status` | `appointment/index.ts`: `canTransition`, `deskTransitions` |

Where core throws a `RangeError`, PHP throws a `RangeException` with the same message. Slot times are local minutes, as in core: converting instants to and from the clinic's zone is the caller's job.

## Signed tokens

A JSON payload with its expiry and purpose, sealed with HMAC-SHA256. A token signed here verifies in Python's `fi_core.signed_token` and the other way round; fi-core's `contracts/signed-token-vectors.json` holds both to the same bytes.

```php
use FreeIntelligence\Security\SignedToken;

$token   = SignedToken::sign(['id' => 42], $key, time() + 86400, 'confirmar', $appointmentStart);
$payload = SignedToken::verify($token, $key, 'confirmar', $appointmentStart);   // the payload, or null
```

`bind` goes into the MAC without travelling, so the token dies when the value it was bound to moves. A wrong purpose, an expired token or a broken seal all give `null`. `now: 0` checks the seal alone.

## Rate limits

`WindowCounter` allows a key `$max` uses per window. Every allowed use restarts the window; a denied one writes nothing.

```php
use FreeIntelligence\RateLimit\{ClientIp, TransientCounterStore, WindowCounter};

$limit = new WindowCounter(new TransientCounterStore('shop_rl_'));
if (!$limit->allows('otp|' . ClientIp::fromServer($_SERVER), 5, 15 * 60)) {
    return new WP_Error('too_many', 'Demasiados intentos.', ['status' => 429]);
}
```

`TransientCounterStore` names each transient `prefix . md5(key)`, so any key fits WordPress's name limit. `MemoryCounterStore` takes a `Clock` and is for tests. `ClientIp` reads `REMOTE_ADDR` only, and answers `unknown` when it isn't an address: forwarded headers are whatever the client says they are.

## Install

Releases are published to a read-only mirror, so point Composer at it and pin a version:

```json
{
    "repositories": [{ "type": "vcs", "url": "https://github.com/BernardUriza/fi-php" }],
    "require": { "free-intelligence/fi-php": "0.6.0" }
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
