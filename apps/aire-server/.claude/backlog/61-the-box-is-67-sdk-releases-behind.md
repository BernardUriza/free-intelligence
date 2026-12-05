# The box is 67 SDK releases behind, and only the direct dependencies are pinned

Status: **Proposed**
Proposed: 2026-12-05 by Claude (measured while pinning `requirements.txt`)

## What it is

The gated `/health` reported what the droplet really runs on 2026-12-05:
`claude-agent-sdk 0.2.123` (bundled CLI 2.1.215), `fastapi 0.139.2`,
`sse-starlette 3.4.6`, `uvicorn 0.51.0`. A fresh install that day fetched
`claude-agent-sdk 0.2.190` (CLI 2.1.337), `fastapi 0.165.2`, `sse-starlette 3.7.1`.

PR #783 pinned the file to the box, so CI now tests what runs. Two things stay open:

1. **The upgrade itself.** The suite passed on both sets that day, so nothing
   known blocks it. It is a deliberate
   change to production, one package per PR, each gated by the canary.
2. **Transitive dependencies are not pinned.** `starlette`, `pydantic`, `mcp`
   and the rest still resolve to whatever is newest on a re-provision. The box's
   own set cannot be read without a shell: `versions()` reports only what
   `requirements.txt` names.

## Canonical path to reuse (Art. 6)

- `arming.versions()` already derives its list from `requirements.txt`; a
  constraints file (`pip install -c`) would extend the same reading to the
  transitive set with no new code.
- `requirements-nickname.txt`'s header names `[dependency-groups]` (PEP 735) as
  the 2026 form and why the box's pip 24.0 cannot use it yet.

## The decision that's the owner's

Whether to upgrade the SDK now or stay on 0.2.123 until something needs the newer one.

## Status / next step

Nothing built beyond the pin. Next: a constraints file generated from a clean
install of the pinned set, committed, and passed with `-c` in CI and bootstrap.
