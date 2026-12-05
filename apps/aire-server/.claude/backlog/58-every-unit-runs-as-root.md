# Every unit runs as root

Status: **Proposed**
Proposed: 2026-12-05 by Claude (the robustness review Bernard asked for)

## What it is

All six units under `server/deploy/` carry `User=root`, and the engine spawns
agents that hold file tools. The cage ([#24](24-the-casita-is-not-a-cage.md),
`engine/cage.py`) confines those tools to the casita with a `PreToolUse` hook,
and `Bash` stays out of every mode. So the wall between an agent and the box is
one hook in application code, on a machine reachable from the internet, running
as the user that owns `/etc/aire/env`.

Root is also what forced `acceptEdits`: the CLI refuses `bypassPermissions`
under root (CLAUDE.md, verified 2026-07-20).

## Canonical path to reuse (Art. 6)

- `infra/remote-bootstrap.sh` is where a dedicated user would be created.
- `infra/README.md` records why the units are root today: CI restarts them
  without `sudo`. A sudoers line scoped to `systemctl restart aire-*` keeps that.
- systemd's own hardening (`ProtectSystem`, `ReadWritePaths`, `NoNewPrivileges`)
  can go on the units before any user changes, one directive per PR.

## The decision that's the owner's

Whether the droplet stays "Bernard's Linux curriculum" as root, or the daemon
moves to its own user while his SSH door stays as it is.

## Status / next step

Nothing built. Lowest-risk first step: `NoNewPrivileges=yes` and `ProtectSystem`
on `aire-nickname.service`, which holds no credential and spawns nothing.
