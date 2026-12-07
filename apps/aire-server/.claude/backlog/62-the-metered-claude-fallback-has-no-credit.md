# The metered Claude fallback has no credit

Status: **Proposed**
Proposed: 2026-12-07 by Claude (split from #60 when its backup seat went live)

## What it is

`claude/apikey/fallback` is armed and answers Anthropic 400 `invalid_request_error`
("Your credit balance is too low"), last probed 2026-12-07 17:06 UTC on the box.
The chain now has two live seats, so this is the third slot and not the second.
While it stays armed and dead, the nightly costwatch probe goes red on it.

## Canonical path to reuse (Art. 6)

- With credit, or with a new key: `gh secret set AIRE_ENV_ANTHROPIC_API_KEY_FALLBACK`
  and `gh workflow run aire-server-credential.yml -f name=ANTHROPIC_API_KEY_FALLBACK`
  (`server/infra/README.md`, "Rotating one failover credential").
- `contencion-oauth-no-se-arregla-con-dinero`: a dry OAuth pool is answered with
  another seat, which is what #60 did.

## The decision that's the owner's

Put credit on the key (spend), or disarm the slot so `/health` and the probe stop
counting it. Disarming needs a remove path that `set_env.sh` does not have yet.

## Status / next step

Waiting on that decision.
