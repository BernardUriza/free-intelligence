"""The client side of persona-runner's turn tickets: wait for a job's result, follow its live events.

A turn opened with ``POST /v1/turn/jobs`` keeps running on the runner; the caller asks
``GET /v1/turn/jobs/{id}?wait_s=N`` in short long-polls (each well under an ingress cap) and may
follow ``GET /v1/turn/jobs/{id}/events``, reconnecting from the last id. What a caller does with an
outcome (an error frame, a failover to a sibling, a deferred reply) stays with the caller. Pass an
``httpx.AsyncClient``; httpx is imported lazily.
"""

from __future__ import annotations

import asyncio
import time
from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass
from typing import Any, Literal

from .sse import aiter_frames

PollStatus = Literal["done", "vanished", "refused", "invalid", "unreachable", "expired"]


@dataclass(frozen=True)
class JobPoll:
    """How waiting on a ticket ended: ``done`` carries the body, ``refused`` the HTTP status."""

    status: PollStatus
    body: dict[str, Any] | None = None
    http_status: int | None = None
    detail: str = ""


async def poll_turn_job(
    client: Any,
    job_url: str,
    headers: dict[str, str],
    *,
    deadline: float,
    wait_s: float = 50.0,
    max_transient: int | None = 3,
    is_transient: Callable[[BaseException], bool] = lambda _exc: True,
    retry_delay_s: float = 1.0,
    timeout: Any = None,
    on_retry: Callable[[BaseException], None] | None = None,
) -> JobPoll:
    """Long-poll the ticket until it is done or ``deadline`` (``time.monotonic``) passes.

    A dropped poll is asked again: up to ``max_transient`` in a row (``None`` = while the clock
    lasts) for errors ``is_transient`` accepts. 404 means the runner lost the turn (``vanished``).
    """
    import httpx

    failures = 0
    while (left := deadline - time.monotonic()) > 0:
        params = {"wait_s": f"{max(1.0, min(wait_s, left)):.0f}"}
        try:
            kwargs = {"params": params, "headers": headers}
            if timeout is not None:
                kwargs["timeout"] = timeout
            resp = await client.get(job_url, **kwargs)
        except httpx.HTTPError as exc:
            failures += 1
            if not is_transient(exc) or (
                max_transient is not None and failures >= max_transient
            ):
                return JobPoll("unreachable", detail=type(exc).__name__)
            if on_retry is not None:
                on_retry(exc)
            await asyncio.sleep(retry_delay_s)
            continue
        failures = 0
        if resp.status_code == 404:
            return JobPoll("vanished", http_status=404)
        if resp.status_code != 200:
            return JobPoll(
                "refused", http_status=resp.status_code, detail=resp.text[:200]
            )
        try:
            body = resp.json()
        except ValueError:
            return JobPoll("invalid", http_status=200)
        if not isinstance(body, dict):
            return JobPoll("invalid", http_status=200)
        if body.get("status") == "done":
            return JobPoll("done", body=body, http_status=200)
    return JobPoll("expired")


async def tail_turn_job(
    client: Any,
    job_url: str,
    headers: dict[str, str],
    *,
    timeout: Any = None,
    reconnect_delay_s: float = 1.0,
) -> AsyncIterator[dict[str, Any]]:
    """Each event the ticket logs, in order, until its ``done`` frame or a non-200 answer.

    A dropped stream reconnects with ``Last-Event-ID`` from the last id seen.
    """
    import httpx

    cursor = 0
    while True:
        kwargs: dict[str, Any] = {"headers": {**headers, "Last-Event-ID": str(cursor)}}
        if timeout is not None:
            kwargs["timeout"] = timeout
        try:
            async with client.stream("GET", f"{job_url}/events", **kwargs) as resp:
                if resp.status_code != 200:
                    return
                async for frame in aiter_frames(resp.aiter_lines()):
                    if frame.event == "done":
                        return
                    if frame.id and frame.id.isdigit():
                        cursor = int(frame.id)
                    data = frame.json()
                    if isinstance(data, dict):
                        yield data
        except httpx.HTTPError:
            pass
        await asyncio.sleep(reconnect_delay_s)
