# Dead code is found by an instrument, not by reading — and the gate keeps it from coming back

Registered 2026-12-04 (DEAD-CODE-1). ruff only sees one file at a time: it cannot tell that a function
nobody calls is dead (astral-sh/ruff#872, open). These three do, each over its own stack:

| Stack | Tool | Command | Config |
|---|---|---|---|
| TS (core, fi-glass, og118-web) | knip v6 | `pnpm deadcode:ts` | `knip.json` |
| Python (fi-runner, fi-core, og118 server, server-bot) | vulture | `make deadcode-py` | `vulture.toml` |
| PHP (FERCEA, its own repo) | shipmonk/dead-code-detector | `npm run analyse` | its `phpstan.neon` |

## How to read a finding

- **A finding is a candidate, never a verdict.** Before deleting, grep the whole repo for the name (code,
  configs, scripts). Registries by string (MCP tool tables, uvicorn `app:app`, WordPress hook callbacks,
  Discord `on_ready`) are invisible to all three.
- **A decorator on an attribute is a registration.** `@loop.before_loop`, `@router.get`, `@app.command`: the framework
  calls the function, nobody names it. Before deleting a decorated function, read its decorator, not only grep its name.
  PR #761 deleted server-bot's `_reflection_boot_warmup` (`@_reflection_check.before_loop`, the guard against the
  2026-07-16 boot 503s) on a name-only grep; BAIR blocked it. `vulture.toml` now ignores `@*.before_loop` and kin.
- **vulture at 60% is triage; at 100% it blocks.** Dataclass, pydantic and enum fields show up at 60% and are
  not dead.
- **A false positive is whitelisted with its reason**, in `ignore_names`/`ignore_decorators` (vulture) or
  `ignore`/`entry` (knip). Never a blanket ignore of a folder that hides real code.

## What the tools cannot see, on purpose

- **A library's published API.** knip treats `package.json#exports` as entries, so an exported symbol with
  no caller in the monorepo is not reported. Removing one is a breaking release, decided apart.
- **fi-php.** As a library its public API has no caller inside the package; its consumer, FERCEA, is the
  one that runs shipmonk.
- **aurity.** Its unimported components are the inventory fi-glass extracts from (CLAUDE.md), not garbage.
  It is out of `deadcode:ts`.
- **FERCEA global functions** named as strings in `add_action`/`register_rest_route`: no mature detector
  reads them.

## The trap already paid

`free-intelligence-core` and `fi-glass` build with tsdown and their tsconfig has `noEmit` and no `outDir`, so
knip cannot map `dist/*` back to `src/`. `knip.json` gives each package its `src/` entries explicitly.

## Presence check

A gate that cannot fail proves nothing. When you change a config, plant one dead export or function, run the
command, see it fail, take it out.
