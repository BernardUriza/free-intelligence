"""Where the gateway's memory is KEPT: the schema, the pool, and the blob table.

Split out of `gateway_mirror` on 2026-08-22, when #41 added a second table and
the module was carrying three concepts at once. The cut is the one the rules
already name: **the daemon owns the DDL** ([[write-only-daemon]] §3), and a
schema change is an API change between the two halves — so the contract the
front reads deserves a home of its own, the way `deps.py` is the engine's.

`gateway_mirror` now answers only "what gets appended"; this module answers
"where, and under what shape".
"""

from __future__ import annotations

import json
import os
import time
from typing import Any

from .deps import dsn

_pool: Any = None
_loop: Any = None
# Fingerprint -> when this process last asserted it (#41). A cache, never memory.
#
# It EXPIRES, and the expiry is the whole point. Skipping the INSERT is worth
# doing — measured on the live pen, a no-op INSERT on an already-open pooled
# connection costs 24 ms, and it sits on the relay's critical path — but the
# cache makes a claim it cannot verify: "the database still holds this". The
# broom can delete a fingerprint that has no surviving row referencing it, and a
# process that used that value 40 days ago, went quiet, and used it again would
# then write a reference to a row that no longer exists. Re-asserting on a cadence
# far shorter than the broom's closes that window: anything used inside the TTL
# has rows well inside the retention period, so the broom will not touch it.
BLOB_TTL_S = float(os.environ.get("AIRE_BLOB_TTL_S", "21600"))  # 6h vs a daily sweep
_stored: dict[str, float] = {}

DDL = """
CREATE TABLE IF NOT EXISTS aire_gateway_log (
  seq             bigserial PRIMARY KEY,
  ts              timestamptz NOT NULL DEFAULT now(),
  exchange        text NOT NULL,
  kind            text NOT NULL,
  session_id      text,
  agent_id        text,
  parent_agent_id text,
  project         text,
  model           text,
  body            jsonb,
  stop_reason     text,
  usage           jsonb,
  status          int,
  holder          text
);
CREATE INDEX IF NOT EXISTS aire_gateway_log_session_idx
  ON aire_gateway_log (session_id);
CREATE INDEX IF NOT EXISTS aire_gateway_log_exchange_idx
  ON aire_gateway_log (exchange);
ALTER TABLE aire_gateway_log ADD COLUMN IF NOT EXISTS holder text;

-- #41: the handful of values every request repeats (33 distinct system arrays
-- and 9 tool sets across 585 measured rows), each kept once under its
-- fingerprint. Created as role `aire`, so the reader's default-privileges grant
-- covers it the moment it exists.
CREATE TABLE IF NOT EXISTS aire_gateway_blob (
  fingerprint text PRIMARY KEY,
  first_seen  timestamptz NOT NULL DEFAULT now(),
  body        jsonb NOT NULL
);
"""


async def pool() -> Any:
    """The mirror's pool, per event loop — the law `db.pool` already keeps: a pool
    handed to a loop that did not create it awaits sockets nobody serves, and
    under uvloop that is a segfault, not an exception."""
    global _pool, _loop
    import asyncio

    running = asyncio.get_running_loop()
    if _pool is None or _loop is not running:
        import asyncpg

        _pool = await asyncpg.create_pool(dsn(), min_size=0, max_size=2)
        _loop = running
        await _pool.execute(DDL)
    return _pool


async def reset() -> None:
    """Drop the cached pool and the fingerprint cache — a database that went
    away and came back, or a test that wants a cold process."""
    global _pool, _loop
    import asyncio

    _stored.clear()
    if _pool is not None and _loop is asyncio.get_running_loop():
        await _pool.close()
    _pool, _loop = None, None


def drop() -> None:
    """`reset` for a database that hung instead of refusing: no await, because
    closing a pool of dead sockets is the wait this exists to end."""
    global _pool, _loop
    stale, _pool, _loop = _pool, None, None
    _stored.clear()
    if stale is not None:
        try:
            stale.terminate()
        except Exception:  # noqa: BLE001 — a pool from a dead loop has nothing left to abort
            pass


async def store_blobs(blobs: dict[str, Any]) -> bool:
    """Keep each repeated value once. False means the caller must inline them
    instead: a reference to a row that was never written is a dangling pointer,
    and the front that reads this log cannot repair one."""
    now = time.monotonic()
    fresh = {f: v for f, v in blobs.items() if now - _stored.get(f, -BLOB_TTL_S) >= BLOB_TTL_S}
    if not fresh:
        return True
    try:
        conn = await pool()
        for digest, value in fresh.items():
            await conn.execute(
                "INSERT INTO aire_gateway_blob (fingerprint, body) VALUES ($1, $2::jsonb)"
                " ON CONFLICT (fingerprint) DO NOTHING", digest, json.dumps(value))
            _stored[digest] = now
        return True
    except Exception as exc:  # noqa: BLE001 — degrade to a fat row, never a dangling ref
        print(f"GATEWAY-MIRROR blob append failed: {type(exc).__name__}: {exc}")
        return False
