"""Armed is not alive: each rotor slot is asked of its provider.

`/health` called a revoked backup token "armed" for as long as its env var was
set. These tests pin what the probe concludes from each answer a provider can
give, and that it never repeats a provider's message, which can echo a key.
"""

import httpx
import pytest
from fastapi.testclient import TestClient

from aire import bearer, door, probe
from aire.engine.credentials import AMBIENT, Slot

OWNER, CANARY = "the-owners-token", "the-fronts-token"
OAUTH = Slot("claude/oauth/backup", "claude", "oauth", {"CLAUDE_CODE_OAUTH_TOKEN": "tok", "ANTHROPIC_API_KEY": ""})
CARD = Slot("claude/apikey/fallback", "claude", "apikey", {"ANTHROPIC_API_KEY": "sk-ant", "CLAUDE_CODE_OAUTH_TOKEN": ""})
SEAT = Slot("codex/oauth/primary", "codex", "oauth", {"CODEX_HOME": "/root/.codex"})
CODEX_KEY = Slot("codex/apikey/fallback", "codex", "apikey", {"CODEX_API_KEY": "sk-oai"})


async def _ask(slot: Slot, status: int, body: dict | None = None) -> tuple[dict, httpx.Request | None]:
    seen: list[httpx.Request] = []

    def answer(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(status, json=body or {})

    async with httpx.AsyncClient(transport=httpx.MockTransport(answer)) as client:
        result = await probe._one(client, slot)
    return result, (seen[0] if seen else None)


@pytest.mark.asyncio
async def test_a_seat_that_answers_is_alive_and_was_asked_as_an_oauth_caller():
    result, request = await _ask(OAUTH, 200)
    assert result["state"] == "alive"
    assert request.headers["authorization"] == "Bearer tok"
    assert request.headers["anthropic-beta"] == probe.OAUTH_BETA
    assert "x-api-key" not in request.headers


@pytest.mark.asyncio
async def test_a_revoked_token_is_dead_and_only_its_error_type_is_repeated():
    body = {"type": "error", "error": {"type": "authentication_error", "message": "token tok has been revoked"}}
    result, _ = await _ask(OAUTH, 401, body)
    assert (result["state"], result["status"], result["kind"]) == ("dead", 401, "authentication_error")
    assert "tok" not in str(result).replace("authentication_error", ""), "a provider message can echo a credential"


@pytest.mark.asyncio
async def test_a_card_with_no_credit_is_dead_though_its_key_is_valid():
    body = {"type": "error", "error": {"type": "invalid_request_error", "message": "credit balance is too low"}}
    result, request = await _ask(CARD, 400, body)
    assert result["state"] == "dead" and request.headers["x-api-key"] == "sk-ant"


@pytest.mark.asyncio
async def test_a_burned_pool_is_limited_not_dead():
    result, _ = await _ask(OAUTH, 429, {"error": {"type": "rate_limit_error"}})
    assert result["state"] == "limited", "a pool that refills on a clock must not page anyone"


@pytest.mark.asyncio
async def test_a_provider_outage_is_not_blamed_on_the_credential():
    result, _ = await _ask(CARD, 529)
    assert result["state"] == "unreachable"


@pytest.mark.asyncio
async def test_a_plan_seat_with_no_cheap_probe_is_reported_unprobed_never_guessed():
    for slot in (SEAT, AMBIENT):
        result, request = await _ask(slot, 200)
        assert result["state"] == "unprobed" and request is None


@pytest.mark.asyncio
async def test_a_codex_key_is_asked_of_openai():
    result, request = await _ask(CODEX_KEY, 200)
    assert result["state"] == "alive" and request.url.host == "api.openai.com"


@pytest.mark.asyncio
async def test_every_slot_is_asked_at_once_and_answered_in_chain_order(monkeypatch):
    """One slow provider must not make the nightly watch wait once per slot."""
    transport = httpx.MockTransport(lambda request: httpx.Response(200, json={}))
    real = httpx.AsyncClient
    monkeypatch.setattr(probe.httpx, "AsyncClient", lambda **_k: real(transport=transport))
    results = await probe.probe_all([OAUTH, SEAT, CARD, CODEX_KEY])
    assert [r["slot"] for r in results] == [OAUTH.name, SEAT.name, CARD.name, CODEX_KEY.name]
    assert [r["state"] for r in results] == ["alive", "unprobed", "alive", "alive"]


def test_the_probe_answers_to_the_owner_only(monkeypatch):
    monkeypatch.setenv("AIRE_AUTH_TOKEN", OWNER)
    monkeypatch.setattr(bearer, "ACCEPTED_TOKENS", (OWNER, CANARY))
    monkeypatch.setattr(door, "ACCEPTED_TOKENS", (OWNER, CANARY))
    from aire.server import app

    client = TestClient(app, raise_server_exceptions=False)
    refused = client.post("/credentials/probe", headers={"authorization": f"Bearer {CANARY}"})
    assert refused.status_code == 401
    assert "owner only" in refused.json()["detail"], "the door let the canary in; the ROUTE must refuse it"
    assert client.post("/credentials/probe").status_code == 401
