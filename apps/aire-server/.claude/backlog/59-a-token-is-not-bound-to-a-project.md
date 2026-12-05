# A token is not bound to a project

Status: **Proposed**
Proposed: 2026-12-05 by Claude (promoting the open item recorded in
[`write-only-daemon.md`](../rules/write-only-daemon.md) on 2026-11-16)

## What it is

`intake.owners_only` refuses invited keys and nothing else. Any constant token
(`AIRE_AUTH_TOKEN`, `_CANARY_`, `_RUNNER_`, `_PULSE_`, `_BAIR_`) lists every
casita, reads every project's documents, versions and chat transcripts, and
writes or deletes any project's corpus. Two of those tokens live as GitHub
Actions secrets.

The rule file states this plainly and calls the binding "an open item, not
built". It had no card, so it had no owner and no status.

## Canonical path to reuse (Art. 6)

- `engine/lanes.py` already maps a door token to a consumer by name. The same
  table can carry the projects that consumer may touch.
- `door.llm_door` is where the lane is stamped on `request.state`; the project
  check belongs beside it, before any handler runs.

## The decision that's the owner's

Which consumer owns which projects, and whether `AIRE_AUTH_TOKEN` stays global.

## Status / next step

Nothing built. Next: list which token each consumer really uses against which
project, from `aire_spend` and the gateway log, so the table starts from fact.
