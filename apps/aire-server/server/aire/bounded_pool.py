"""A pool whose callers get an answer or an error, never an endless wait.

Measured on asyncpg 0.31 against a socket that goes silent without closing,
which is what Azure did to this daemon on 2026-12-28. With no `command_timeout`
a query waits forever. Cancelling it from outside does not help: handing the
connection back waits for a cancel request that travels the same dead route, so
an `asyncio.wait_for` around the call never returns either.

Two bounds together end it. `command_timeout` cuts the query, and
`acquire(timeout=)` gives the hand-back a budget, after which asyncpg aborts the
socket and the next caller gets a fresh one. The pool's own `fetch` and
`execute` shortcuts acquire with no timeout, so they are wrapped here.
"""

from __future__ import annotations

import os
import weakref
from typing import Any

CONNECT_TIMEOUT_S = float(os.environ.get("AIRE_DB_TIMEOUT", "10"))
COMMAND_TIMEOUT_S = float(os.environ.get("AIRE_DB_COMMAND_TIMEOUT_S", "30"))

_live: weakref.WeakSet[BoundedPool] = weakref.WeakSet()


class BoundedPool:
    def __init__(self, inner: Any) -> None:
        self._inner = inner

    def acquire(self) -> Any:
        return self._inner.acquire(timeout=CONNECT_TIMEOUT_S)

    async def execute(self, query: str, *args: Any, timeout: float | None = None) -> str:
        async with self.acquire() as conn:
            return await conn.execute(query, *args, timeout=timeout)

    async def fetch(self, query: str, *args: Any, timeout: float | None = None) -> list[Any]:
        async with self.acquire() as conn:
            return await conn.fetch(query, *args, timeout=timeout)

    async def expire(self) -> None:
        await self._inner.expire_connections()

    async def close(self) -> None:
        await self._inner.close()


async def open_pool(dsn: str, **kwargs: Any) -> BoundedPool:
    """The one way this codebase opens a pool. asyncpg is imported here, never
    at module import, so a process that never touches Postgres never loads it."""
    import asyncpg

    kwargs.setdefault("timeout", CONNECT_TIMEOUT_S)
    kwargs.setdefault("command_timeout", COMMAND_TIMEOUT_S)
    pool = BoundedPool(await asyncpg.create_pool(dsn, **kwargs))
    _live.add(pool)
    return pool


async def connect(dsn: str) -> Any:
    """One connection held for a whole run (the pen, a oneshot). Not pooled, so
    there is no hand-back to wait on: `command_timeout` alone bounds it."""
    import asyncpg

    return await asyncpg.connect(dsn, timeout=CONNECT_TIMEOUT_S, command_timeout=COMMAND_TIMEOUT_S)


async def expire_all() -> None:
    """Every connection this process holds is replaced on its next use. Called
    when the database stopped answering: the idle ones are as dead as the one
    that failed, and each would otherwise cost one caller a full timeout."""
    for pool in list(_live):
        await pool.expire()
