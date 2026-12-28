"""The shared engine singleton, built lazily against Postgres. Its own module so
every router (messages, artifacts) can reach it WITHOUT importing server.py —
that would be circular. The pool dies with the database; a dropped engine just
rebuilds on the next call (the store is the truth, the pool a cache)."""

from __future__ import annotations

import asyncio
import contextlib
import os

from .engine import Engine
from .listen.applog import _now, append
from .store import create_postgres_session_store


class MissingDSN(RuntimeError):
    """`AIRE_DATABASE_URL` is not set. Raised instead of defaulting, because the
    default this replaced was a developer's laptop — on the droplet that resolves
    to nothing, and the mirror swallows a dead connection by design, so the daemon
    would relay perfectly while its memory quietly stopped existing."""


def dsn() -> str:
    url = os.environ.get("AIRE_DATABASE_URL", "")
    if not url:
        raise MissingDSN("AIRE_DATABASE_URL is not set")
    return url


_engine: Engine | None = None
CLOSE_S = 15.0


async def get_engine() -> Engine:
    global _engine
    if _engine is None:
        _engine = Engine(await create_postgres_session_store(dsn()))
    return _engine


def drop_engine() -> None:
    """The cached pool (store + clients) dies with the database; let the next
    request rebuild it against the database once it's back up."""
    global _engine
    engine, _engine = _engine, None
    stale = getattr(getattr(engine, "session_store", None), "pool", None)
    if stale is not None:
        with contextlib.suppress(Exception):
            stale.terminate()


def _say(line: str) -> None:
    print(line, flush=True)
    with contextlib.suppress(OSError):
        append(line)


async def shut_down() -> None:
    """The daemon is stopping. Name every turn the stop is about to cut, then
    close the pool so each client's last transcript entries reach the store.

    A background turn has no caller left to notice: after the restart its
    status reads `running: false`, which is also what a finished turn reads.
    The line in the log is the only thing that tells the two apart."""
    global _engine
    engine, _engine = _engine, None
    if engine is None:
        return
    for key in engine.detached.in_flight():
        _say(f"{_now()} - TURN-CUT {key} background turn cut by a daemon stop")
    if engine.pool.flying:
        _say(f"{_now()} - STOP with {len(engine.pool.flying)} turns in flight")
    with contextlib.suppress(Exception):
        async with asyncio.timeout(CLOSE_S):
            await engine.aclose()
