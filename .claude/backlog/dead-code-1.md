# DEAD-CODE-1 — detectores de código muerto por stack y la limpieza que encontraron

Status: **Done** 2026-12-04 — detectores, limpieza y job del PR gate
Proposed: 2026-12-04 by Bernard («¿cómo mejorar el código, más limpio, menos basura no usada?»)

## Qué es

Ruff sólo ve archivo por archivo. Se agregó un detector de programa completo por stack, se borró lo que
encontraron y se metieron al PR gate. Regla: `.claude/rules/dead-code-gate.md`.

## Entregado

- **Python** (PR #761): vulture (`vulture.toml`, `make deadcode-py`). 363 líneas borradas en fi-core,
  fi-runner, og118 server y server-bot, entre ellas el repositorio de sync de SerenityOps, cuyo endpoint ya no
  existía. Sus tablas siguen en el schema. **Breaking en fi-core:** el próximo release es 2.0.0.
- **TS** (PR #762): knip v6 (`knip.json`, `pnpm deadcode:ts`). Se recortaron los barrels, se quitaron exports
  que sólo se usaban en su archivo y core ahora declara vitest.
- **PHP** (FERCEA `c713a29`): shipmonk dentro de su PHPStan; la primera corrida dio cero.

- **Gate**: job `dead-code` en `pr-gate.yml` (knip + vulture al 100%).

## Decisiones de Bernard

- Cuándo publicar fi-core 2.0.0 (los borrados de API pública ya están en main cuando #761 entra).
- Si las tablas `serenityops_snapshots` y `user_sync_tokens` se borran de la base (hoy nada las lee ni escribe).
