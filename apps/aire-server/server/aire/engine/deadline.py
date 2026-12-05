"""A turn's clocks. Nothing bounded a turn: a `claude` or `codex` process that
stopped talking kept its session lock and one of the pool's two RAM slots until
the next restart, with `/health` green the whole time. Two clocks end that.

- **Silence**, not duration. A book runs for an hour and is healthy; a hung
  process is silent. `bounded` restarts its clock on every message the backend
  yields, so a long turn is never cut and a dead one is cut after
  `AIRE_TURN_IDLE_S` of nothing.
- **Birth**. The client spawns under the pool's guard, so a spawn that never
  returns blocked every other session too. `spawn` gives it `AIRE_SPAWN_TIMEOUT_S`.

`asyncio.timeout`, never `wait_for`: the SDK's client must be driven from the
task that entered it, and a helper that moves the await into another task
breaks that.
"""

import asyncio
import contextlib
import os
from collections.abc import AsyncIterator, Awaitable
from typing import Any

import anyio

IDLE_S = float(os.environ.get("AIRE_TURN_IDLE_S", "900"))
SPAWN_S = float(os.environ.get("AIRE_SPAWN_TIMEOUT_S", "120"))
REAP_S = 10.0


class TurnStalled(Exception):
    """The backend went silent past its clock. The turn is over and its client
    is not safe to reuse."""


def stalled_event(exc: TurnStalled) -> dict[str, Any]:
    return {"type": "error", "error": "turn_stalled",
            "detail": f"{exc}. Its client is retired; send the turn again to continue."}


async def shielded(cleanup: Awaitable[Any]) -> None:
    """Finish `cleanup` even while its task is being cancelled: a caller that
    hung up must not leave a half-spoken client in the pool."""
    with anyio.CancelScope(shield=True):
        await cleanup


async def bounded(stream: AsyncIterator[Any], idle_s: float | None = None) -> AsyncIterator[Any]:
    """`stream`, with at most `idle_s` of silence between two messages."""
    limit = IDLE_S if idle_s is None else idle_s
    stream = aiter(stream)
    try:
        while True:
            try:
                async with asyncio.timeout(limit):
                    message = await anext(stream)
            except StopAsyncIteration:
                return
            except TimeoutError as exc:
                raise TurnStalled(f"the agent said nothing for {limit:.0f}s") from exc
            yield message
    finally:
        close = getattr(stream, "aclose", None)
        if close is not None:
            with contextlib.suppress(Exception):
                await close()


async def spawn(client: Any, limit_s: float | None = None) -> None:
    """Enter `client` (its process starts here) or give up loudly."""
    limit = SPAWN_S if limit_s is None else limit_s
    try:
        async with asyncio.timeout(limit):
            await client.__aenter__()
    except TimeoutError as exc:
        with contextlib.suppress(Exception):
            async with asyncio.timeout(REAP_S):
                await client.__aexit__(None, None, None)
        raise TurnStalled(f"the agent process did not start within {limit:.0f}s") from exc
