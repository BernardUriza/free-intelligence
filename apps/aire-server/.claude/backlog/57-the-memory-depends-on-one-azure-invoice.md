# The memory depends on one Azure invoice

Status: **Proposed**
Proposed: 2026-12-05 by Claude (the robustness review Bernard asked for)

## What it is

[#7](07-backups.md) dropped the `pg_dump` because Azure Flexible Server already
keeps 7 days of point-in-time restore. That reasoning covered an accidental
`DELETE`, corruption and a bad migration. It did not cover the failure that
happened three months later: in October 2026 the subscription went PastDue and
everything in it stopped answering. Point-in-time restore lives inside the same
subscription, so it is unavailable in exactly that case.

The database is the one irreplaceable piece (`README`: "delete the database and
AIRE is dead"), and today a copy of it exists nowhere outside Azure.

## Canonical path to reuse (Art. 6)

- `aire-sweep.timer` is the pattern for a nightly oneshot on the box.
- The droplet has 10 GB and no room for dumps; the copy has to land elsewhere.
- `infra/growth.py` already measures the database's size, so the cost of a
  weekly dump can be computed before anything is built.

## The decision that's the owner's

1. Where the copy lives. Every option that is off Azure costs storage, and
   [[do-budget]] forbids a new paid DigitalOcean resource without Bernard's word.
2. How often, and how many copies are kept.
3. Whether a restore is rehearsed once, since an untested dump is a hope.

## Status / next step

Nothing built. Next: measure the dump's size with `growth.py`'s figure, then
bring Bernard the cheapest off-Azure home with its monthly cost.
