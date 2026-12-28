"""What /health tells whom (backlog #40).

Two things must both hold and they pull against each other: an operator has to
be able to see which guards are silently off — that is the whole point of
`arming.py` — and this endpoint is the ONE route the door lets through with no
token at all, so the same list must not be readable from the internet. A list of
which defences are currently down is reconnaissance, not health.
"""

import os

import pytest
from fastapi.testclient import TestClient

TOKEN = "the-owners-own-door-token"


@pytest.fixture()
def client(monkeypatch):
    monkeypatch.setenv("AIRE_AUTH_TOKEN", TOKEN)
    monkeypatch.setenv("AIRE_MAX_SPEND_USD", "20")
    monkeypatch.delenv("AIRE_VERB_TOKEN", raising=False)
    import aire.bearer

    monkeypatch.setattr(aire.bearer, "ACCEPTED_TOKENS", (TOKEN,))
    # The test client runs each request on a new event loop, and an engine left by an
    # earlier request holds a pool bound to a dead one: /health then answers degraded.
    monkeypatch.setattr("aire.deps._engine", None)
    from aire.server import app

    return TestClient(app, raise_server_exceptions=False)


def test_an_anonymous_caller_learns_nothing_about_the_guards(client):
    body = client.get("/health").json()
    assert body["status"] in ("ok", "degraded")
    assert "armed" not in body and "disarmed" not in body, \
        "the internet must not read which defences are down"
    assert "credential_slots" not in body


def test_the_owner_sees_every_guard_and_which_are_off(client):
    body = client.get("/health", headers={"authorization": f"Bearer {TOKEN}"}).json()
    assert body["armed"]["spend_backstop"] is True, "the env var is set in this fixture"
    assert body["armed"]["verbs"] is False, "and this one deliberately is not"
    assert "verbs" in body["disarmed"]
    assert body["door_tokens"] == 1


def test_the_owner_sees_the_credential_chain_by_slot_not_just_a_count(client):
    """The count hid which slot was empty. The armed slots are named so an
    empty `oauth-backup` is visible, and the live rotor state rides beside the
    config so costwatch can alarm when every slot is dry (2026-09-15)."""
    body = client.get("/health", headers={"authorization": f"Bearer {TOKEN}"}).json()
    assert isinstance(body["credential_slots_armed"], list)
    assert "credentials_all_dry" in body
    assert "credentials_cooling" in body


def test_the_credential_chain_is_never_readable_anonymously(client):
    body = client.get("/health").json()
    assert "credential_slots_armed" not in body
    assert "credentials_all_dry" not in body


def test_a_wrong_token_is_treated_as_anonymous_not_as_an_error(client):
    body = client.get("/health", headers={"authorization": "Bearer nope"}).json()
    assert body["status"] in ("ok", "degraded")
    assert "disarmed" not in body


def test_the_report_carries_no_secret_value(client):
    """It reports STATE, never values — a count of slots, never a token. A
    monitoring surface that leaks the thing it monitors is worse than none."""
    os.environ["AIRE_VERB_TOKEN"] = "s3cr3t-verb-token"
    try:
        raw = client.get("/health", headers={"authorization": f"Bearer {TOKEN}"}).text
    finally:
        del os.environ["AIRE_VERB_TOKEN"]
    assert "s3cr3t-verb-token" not in raw and TOKEN not in raw


def test_the_owner_sees_how_many_slots_are_busy_and_for_how_long(client):
    """A wedged turn held a slot with /health green. The flight list is what
    lets a watchdog tell a busy engine from a stuck one."""
    body = client.get("/health", headers={"authorization": f"Bearer {TOKEN}"}).json()
    assert body["slots_busy"] == 0 and body["oldest_turn_s"] == 0
    assert "slots_busy" not in client.get("/health").json()


def test_the_owner_sees_what_the_process_really_runs(client):
    """requirements.txt says what to install; this says what got installed."""
    versions = client.get("/health", headers={"authorization": f"Bearer {TOKEN}"}).json()["versions"]
    assert versions["python"].count(".") == 2
    assert versions["claude-agent-sdk"][0].isdigit(), "the SDK the engine drives must be named"
    assert versions["uvicorn"][0].isdigit(), "an extras marker must not hide the package"
    assert "absent" not in versions.values(), "a required package this process cannot import"
    assert "versions" not in client.get("/health").json()


class DeadPool:
    terminated = False

    def terminate(self):
        self.terminated = True


def test_a_database_that_hangs_reads_degraded_and_its_pools_are_dropped(client, monkeypatch):
    """2026-12-28: Azure cut the Postgres under the daemon and its sockets went
    dead without an error. Nothing raised, so /health awaited forever, the pools
    were never rebuilt and the door stayed deaf until a manual restart."""
    import asyncio

    import aire.server
    from aire import db, deps, gateway_store

    async def hang(_detail):
        await asyncio.sleep(3600)

    shared, mirror = DeadPool(), DeadPool()
    monkeypatch.setattr(aire.server, "_alive", hang)
    monkeypatch.setattr(aire.server, "HEALTH_TIMEOUT_S", 0.05)
    monkeypatch.setattr(db, "_pool", shared)
    monkeypatch.setattr(gateway_store, "_pool", mirror)

    response = client.get("/health")

    assert response.status_code == 503
    assert response.json()["detail"] == "TimeoutError"
    assert deps._engine is None and db._pool is None and gateway_store._pool is None
    assert shared.terminated and mirror.terminated


def test_a_dropped_engine_aborts_the_sockets_of_its_store(monkeypatch):
    """Forgetting the engine left its dead pool parked with every query still
    waiting on it; aborting the sockets is what lets those callers fail."""
    from types import SimpleNamespace

    from aire import deps

    pool = DeadPool()
    monkeypatch.setattr(deps, "_engine", SimpleNamespace(session_store=SimpleNamespace(pool=pool)))

    deps.drop_engine()

    assert deps._engine is None and pool.terminated
