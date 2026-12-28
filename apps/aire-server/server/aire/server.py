"""AIRE's HTTP surface — events and files, NEVER a view.

Your apps stop calling `api.anthropic.com` and call AIRE. Same slot (an HTTP
endpoint, not a library you import), but AIRE remembers (Postgres). This
server emits **no HTML, ever** — Bernard's law, twice over:

- [[write-only-daemon]]: every reader/view is a waiter and every waiter lives
  in the front repo (`aire-front`). This repo holds the pen, not the menu.
- The daemon's mouths are `/health` (JSON), the message router (SSE events +
  the #22a background launch), and the artifacts router (#22b — RAW file bytes,
  never HTML, reaching the droplet's DISK not the database). Rendering events
  into pixels is the front's job.

This module is only the wiring: the app, the auth middleware, `/health`, and the
routers. The endpoints live in `messages.py` and `artifacts.py` (one surface per
module — the thirty-line file law); the engine singleton lives in `deps.py`.

Who is admitted, under whose ceiling, holding which slot, lives in `door.py` —
it left this module the day admission stopped being one Bearer comparison and
became per-key budgets, credential lending and a concurrency slot's lifetime.
"""

from __future__ import annotations

import asyncio
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from . import (access, arming, artifacts, ceiling, chat_door, corpus, corpus_door, corpus_versions,
               db, document_door, door, gateway, gateway_store, init_project, messages, openai_gateway,
               probe, spend, tokens)
from .bearer import accepted, presented_token
from .deps import drop_engine, get_engine, shut_down
from .engine import MODES

HEALTH_TIMEOUT_S = float(os.environ.get("AIRE_HEALTH_TIMEOUT_S", "8"))


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """The invited keys (#32d), once. A database that is down must not make the
    door refuse Bernard's own token too — it degrades to the two constants."""
    try:
        await tokens.load()
    except Exception as exc:  # noqa: BLE001 — a blank roster survives; a dead door does not
        print(f"invite tokens unavailable at startup: {exc!r}", flush=True)
    try:
        # Before the door opens, so two concurrent first turns cannot race the
        # DDL and lose a row to a catalog collision (`spend.ensure`).
        await spend.ensure()
    except Exception as exc:  # noqa: BLE001 — same law: accounting never blocks the door
        print(f"spend ledger unavailable at startup: {exc!r}", flush=True)
    try:
        # Same reason as the ledger: the first turn that searches a corpus must
        # not be the one racing its CREATE TABLE.
        await corpus.ensure()
        await corpus_versions.ensure()
    except Exception as exc:  # noqa: BLE001 — a corpus-less door still answers
        print(f"corpus store unavailable at startup: {exc!r}", flush=True)
    yield
    await shut_down()


app = FastAPI(
    title="AIRE",
    description="Substitute for and enhancer of the Claude API",
    lifespan=lifespan,
)


app.add_middleware(BaseHTTPMiddleware, dispatch=door.llm_door)


async def _alive(detail: dict) -> dict:
    """Proof the memory answers, plus — for a caller that carried a token — what
    the daemon has spent this calendar month across every process that ran in it
    (`spend.py`). The engine's RAM ceiling resets on every restart by
    construction, so this figure is the only one a watchdog can alarm on;
    `-1.0` means unreadable, which is not a cheap month."""
    engine = await get_engine()
    await engine.session_store.list_sessions("__health__")
    if detail:
        detail["spend_month_usd"] = await spend.month_to_date()
        # The LIVE rotor state, which the config report (arming.py) cannot see:
        # arming says which slots are ARMED, this says which are burned right
        # now. `credentials_all_dry` is the state that served nothing in silence
        # for 2.5 days on 2026-09-15 — costwatch alarms on it.
        detail["credentials_cooling"] = engine.rotor.cooling_names()
        detail["credentials_all_dry"] = engine.rotor.all_dry()
        detail["slots_busy"] = len(engine.pool.flying)
        detail["oldest_turn_s"] = engine.pool.oldest_s()
    return {"status": "ok", "memory": "postgres", "modes": list(MODES), **detail}


@app.get("/health")
async def health(request: Request) -> JSONResponse:
    """The REAL state of the memory, including a downed database, without
    blowing up. A health endpoint that answers 500 with a traceback is useless
    for monitoring.

    To a caller carrying a door token it ALSO reports which guards are armed
    (`arming.py`). Reachable memory was the only thing this ever proved, so a
    daemon whose spend backstop never armed, whose rotor had one slot and whose
    verbs all answered DENIED still read `{"status": "ok"}` — green for a box
    where every safety was off.

    That half is gated because this endpoint is the one thing the middleware
    lets through unauthenticated, and a list of which defences are currently
    down is reconnaissance, not health. Anonymous callers get exactly what they
    always got; costwatch carries the token."""
    detail = arming.report() if accepted(presented_token(request)) else {}
    try:
        # A database that hangs is not one that refuses: no exception ever comes,
        # so the wait is bounded here and a hang is treated as the outage it is.
        async with asyncio.timeout(HEALTH_TIMEOUT_S):
            return JSONResponse(await _alive(detail))
    except Exception as exc:  # noqa: BLE001 — health catches EVERYTHING, that's its job
        drop_engine()
        db.drop()
        gateway_store.drop()
        return JSONResponse(
            {"status": "degraded", "memory": "unreachable",
             "detail": type(exc).__name__, **detail},
            status_code=503,
        )


app.include_router(messages.router)   # POST a turn (SSE or #22a background), GET status
app.include_router(gateway.router)    # /v1/* — the gateway door (#30), Messages wire format
app.include_router(openai_gateway.router)  # /openai/v1/* — the OpenAI door (#51), lent Azure, metered
app.include_router(artifacts.router)  # GET the casita's files — #22b, the daemon's disk surface
app.include_router(init_project.router)  # POST init — set a casita's fixed prompt (CLAUDE.md)
app.include_router(corpus_door.router)   # #47 — a consumer writes and reads its own corpus
app.include_router(document_door.router)  # #55 — a document back whole, and its versions
app.include_router(chat_door.router)   # #55 — a project's chats, as turns, for the agent on it
app.include_router(access.router)     # #32 — a stranger asks to be let in; Bernard's inbox decides
app.include_router(ceiling.router)    # #51 — the owner moves one key's ceiling without re-minting it
app.include_router(probe.router)      # the owner asks each provider whether an armed credential is alive
