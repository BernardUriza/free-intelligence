# The Claude chain has one live credential

Status: **Done** 2026-12-07 — the backup seat is on the box and answers; the metered fallback moved to #62
Proposed: 2026-12-05 by Claude (the first run of `POST /credentials/probe`)

## What it is

`/health` reports three Claude slots armed and `credential_failover_claude: true`.
The probe asked each one of Anthropic at 2026-12-05 22:08 UTC, through the public door:

| slot | state | status | kind |
|---|---|---|---|
| `claude/oauth/primary` | alive | 200 | |
| `claude/oauth/backup` | **dead** | 401 | `authentication_error` |
| `claude/apikey/fallback` | **dead** | 400 | `invalid_request_error` |
| `codex/oauth/primary` | unprobed | | |
| `codex/apikey/fallback` | alive | 200 | |

The Mac's copies in `~/.secrets/` were asked the same way an hour earlier and
answered the same: the backup token (file dated 2026-09-17) is revoked, and the
metered key (file dated 2026-08-22) answers "Your credit balance is too low".
So the provisioning source and the box agree. Neither holds a working second
Claude credential.

What that means: the day the primary's pool burns or its token is revoked, the
rotor cools it, tries two dead slots, and every Claude turn ends in
`credentials_exhausted`. That already happened once for 2.5 days (2026-09-15).
Costwatch now goes red on this every night until it is fixed, which is the alarm
working, not a regression.

## Canonical path to reuse (Art. 6)

- `infra/provision-do.sh` composes `/etc/aire/env` from `~/.secrets/`; a new
  token goes in `aire-claude-oauth-backup.txt` and a provisioning run installs it.
- [[do-budget]] and `contencion-oauth-no-se-arregla-con-dinero` already say a
  dry pool is answered with a second seat, not with a card.
- A backup from the SAME account as the primary shares its pool (CLAUDE.md): it
  must come from a different Max account.

## The decision that's the owner's

1. Which of his other Max accounts gives the backup seat. Minting it is a
   browser login only he can do, and `setup-token` on an account revokes that
   account's previous token.
2. Whether the metered fallback gets credit (spend) or its slot is disarmed, so
   `/health` stops calling it failover.
3. How the new value reaches the box: this Mac's SSH key was rejected by the
   droplet on 2026-12-04, so a provisioning run needs his door.

## Status / next step

2026-12-05 22:45 UTC: Bernard chose bernardurizadev. A new token was minted with
`claude setup-token` (consent given in an isolated browser context, because the
debug browser's own session is the primary's account and minting there would
have revoked the one live credential). It is saved as
`CLAUDE_CODE_OAUTH_TOKEN_BACKUP=` in `~/.secrets/aire-claude-oauth-backup.txt`
and answers Anthropic 200 as org `7b946828`; the primary still answers 200.

Open: the box. `/etc/aire/env` still holds the revoked token until a
provisioning run installs the new one, and that run needs Bernard's SSH door.
This closes when `POST /credentials/probe` answers `alive` for
`claude/oauth/backup`. The metered fallback (decision 2) is untouched.

2026-12-07 17:06 UTC: installed without a hand on the box. PR #789 added
`scripts/set_env.sh` and the `aire-server-credential` workflow; run 47874665653
replaced the one line, found no turn in flight, restarted the engine and probed:
`claude/oauth/primary` alive 200, `claude/oauth/backup` alive 200,
`claude/apikey/fallback` dead 400. Decision 3 is answered by that workflow and
decision 2 is card [#62](62-the-metered-claude-fallback-has-no-credit.md).
