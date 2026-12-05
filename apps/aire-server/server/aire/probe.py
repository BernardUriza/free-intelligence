"""Is every armed credential ALIVE, asked of the provider itself.

`/health` reports which rotor slots are ARMED, and armed only means an env var
is set. A backup token revoked weeks ago reads armed until the night the
primary burns and the chain rotates onto nothing. On 2026-12-04 the Mac's copy
of the backup answered 401 and nobody could say what the box held.

One request per slot, the cheapest that proves the thing a turn needs:

- a Claude slot sends a one-token message, because a key that authenticates
  but has no credit only fails there (a metered slot pays for ~10 input tokens);
- a Codex key lists models, which proves the key and not its quota;
- a Codex plan seat has no HTTP probe and is reported `unprobed`, never guessed.

It reports and changes nothing: the rotor's cooling state is the engine's, moved
only by real turns. Owner only, because a list of dead credentials is the same
reconnaissance the gated half of `/health` exists to withhold.
"""

from __future__ import annotations

import asyncio
import os
from typing import Any

import httpx
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from . import bearer
from .deps import get_engine
from .lending import OAUTH_BETA

router = APIRouter(prefix="/credentials")

ANTHROPIC_MESSAGES = "https://api.anthropic.com/v1/messages"
OPENAI_MODELS = "https://api.openai.com/v1/models"
MODEL = os.environ.get("AIRE_PROBE_MODEL", "claude-haiku-4-5-20251001")
TIMEOUT_S = 20.0
STATES = {200: "alive", 429: "limited"}


def _claude_headers(slot: Any) -> dict[str, str]:
    base = {"anthropic-version": "2023-06-01", "content-type": "application/json"}
    if slot.access_mode == "oauth":
        return {**base, "authorization": f"Bearer {slot.env['CLAUDE_CODE_OAUTH_TOKEN']}",
                "anthropic-beta": OAUTH_BETA}
    return {**base, "x-api-key": slot.env["ANTHROPIC_API_KEY"]}


async def _knock(client: httpx.AsyncClient, slot: Any) -> httpx.Response | None:
    """The one request that fits this slot, or None when no cheap one exists."""
    if slot.provider == "claude" and slot.env:
        body = {"model": MODEL, "max_tokens": 1, "messages": [{"role": "user", "content": "."}]}
        return await client.post(ANTHROPIC_MESSAGES, headers=_claude_headers(slot), json=body)
    if slot.provider == "codex" and slot.access_mode == "apikey":
        return await client.get(OPENAI_MODELS,
                                headers={"authorization": f"Bearer {slot.env['CODEX_API_KEY']}"})
    return None


def _kind(response: httpx.Response) -> str | None:
    """The provider's error TYPE, never its message: a body can echo a key."""
    try:
        error = response.json().get("error") or {}
    except ValueError:
        return None
    return str(error.get("type") or error.get("code") or "") or None


async def _one(client: httpx.AsyncClient, slot: Any) -> dict[str, Any]:
    try:
        response = await _knock(client, slot)
    except httpx.HTTPError as exc:
        return {"slot": slot.name, "state": "unreachable", "detail": type(exc).__name__}
    if response is None:
        return {"slot": slot.name, "state": "unprobed"}
    if response.status_code >= 500:
        return {"slot": slot.name, "state": "unreachable", "status": response.status_code}
    return {"slot": slot.name, "state": STATES.get(response.status_code, "dead"),
            "status": response.status_code, "kind": _kind(response)}


async def probe_all(slots: list[Any]) -> list[dict[str, Any]]:
    async with httpx.AsyncClient(timeout=TIMEOUT_S) as client:
        return list(await asyncio.gather(*(_one(client, slot) for slot in slots)))


@router.post("/probe")
async def probe(request: Request) -> JSONResponse:
    if not bearer.is_owner(bearer.presented_token(request)):
        return JSONResponse({"detail": "the probe answers to the owner only"}, status_code=401)
    engine = await get_engine()
    results = await probe_all(list(engine.rotor.slots))
    return JSONResponse({"slots": results,
                         "dead": sorted(r["slot"] for r in results if r["state"] == "dead")})
