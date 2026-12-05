"""A turn has clocks, and a turn that leaves dirty takes its client with it.

Before this, nothing bounded a turn: a backend process that went silent kept
its session lock and one of the pool's two slots until the next restart, and a
caller that hung up mid-answer left a client in the pool still speaking the old
turn, which the next turn on that session would then inherit.
"""

import asyncio

import pytest

from aire.engine import deadline, turn as turn_mod
from aire.engine.contract import TurnSpec
from aire.engine.core import Engine
from aire.engine.credentials import Slot
from aire.engine.deadline import TurnStalled, bounded
from aire.engine.pool import Pool

SPEC = TurnSpec(mode="complete")
SLOT = Slot("claude/oauth/primary", "claude", "oauth")


class ResultMessage:
    usage = {"input_tokens": 3, "output_tokens": 2}
    total_cost_usd = 0.0
    subtype = "success"
    error = None
    session_id = "s"


class FakeClient:
    """`answers` decides the turn: True ends it with a result, False goes silent."""

    def __init__(self, answers: bool = True, starts: bool = True) -> None:
        self.answers, self.starts, self.closed = answers, starts, False

    async def __aenter__(self):
        if not self.starts:
            await asyncio.sleep(3600)
        return self

    async def __aexit__(self, *_exc) -> None:
        self.closed = True

    async def query(self, _payload) -> None:
        return None

    async def receive_response(self):
        if not self.answers:
            await asyncio.sleep(3600)
        yield ResultMessage()


@pytest.fixture
def engine(monkeypatch, tmp_path):
    monkeypatch.setattr("aire.engine.core.WORKSPACES", tmp_path)
    monkeypatch.setattr("aire.engine.core.build_options", lambda *a, **k: object())
    monkeypatch.delenv("AIRE_DATABASE_URL", raising=False)
    eng = Engine(session_store=None)
    monkeypatch.setattr(eng, "has_session", _false)
    return eng


async def _false(*_a, **_k) -> bool:
    return False


def _serve_with(monkeypatch, client: FakeClient) -> None:
    monkeypatch.setattr("aire.engine.core.SDKClient", lambda provider="claude", *, options=None: client)


async def _events(engine) -> list[dict]:
    return [ev async for ev in turn_mod._attempt(engine, "p", "s", "hola", SPEC, (), SLOT)]


@pytest.mark.asyncio
async def test_messages_pass_through_and_the_stream_ends():
    async def three():
        for n in range(3):
            yield n

    assert [m async for m in bounded(three(), idle_s=1)] == [0, 1, 2]


@pytest.mark.asyncio
async def test_silence_past_the_clock_is_a_stall_not_a_wait():
    async def silent():
        yield "first"
        await asyncio.sleep(3600)

    seen = []
    with pytest.raises(TurnStalled):
        async for message in bounded(silent(), idle_s=0.05):
            seen.append(message)
    assert seen == ["first"], "what arrived before the silence must still be delivered"


@pytest.mark.asyncio
async def test_a_slow_but_talking_stream_is_never_cut():
    """The clock measures silence, not duration: a long turn is healthy."""
    async def chatty():
        for n in range(4):
            await asyncio.sleep(0.03)
            yield n

    assert [m async for m in bounded(chatty(), idle_s=0.05)] == [0, 1, 2, 3]


@pytest.mark.asyncio
async def test_a_clean_turn_keeps_its_warm_client(engine, monkeypatch):
    client = FakeClient()
    _serve_with(monkeypatch, client)
    events = await _events(engine)
    assert [ev["type"] for ev in events] == ["result"]
    assert engine.pool.clients.get("p/s") is client and not client.closed, \
        "a turn that finished cleanly must not pay a rebirth"


@pytest.mark.asyncio
async def test_a_silent_backend_ends_the_turn_and_retires_its_client(engine, monkeypatch):
    client = FakeClient(answers=False)
    _serve_with(monkeypatch, client)
    monkeypatch.setattr(deadline, "IDLE_S", 0.05)
    events = await asyncio.wait_for(_events(engine), timeout=5)
    assert events[-1]["error"] == "turn_stalled"
    assert "p/s" not in engine.pool.clients and client.closed
    assert not engine.pool.locks.get("p/s"), "the session lock must not outlive the stalled turn"


@pytest.mark.asyncio
async def test_a_caller_that_hangs_up_does_not_leave_a_half_spoken_client(engine, monkeypatch):
    client = FakeClient(answers=False)
    _serve_with(monkeypatch, client)
    running = asyncio.create_task(_events(engine))
    await asyncio.sleep(0.05)
    assert "p/s" in engine.pool.clients, "the turn must be in flight before the hang-up"
    running.cancel()
    with pytest.raises(asyncio.CancelledError):
        await running
    assert "p/s" not in engine.pool.clients and client.closed, \
        "the next turn on this session would have inherited a client mid-answer"


@pytest.mark.asyncio
async def test_a_process_that_never_starts_is_given_up_on_and_never_pooled(engine, monkeypatch):
    client = FakeClient(starts=False)
    _serve_with(monkeypatch, client)
    monkeypatch.setattr(deadline, "SPAWN_S", 0.05)
    events = await asyncio.wait_for(_events(engine), timeout=5)
    assert events[-1]["error"] == "turn_stalled"
    assert "p/s" not in engine.pool.clients
    assert not engine.pool.guard.locked(), "a stalled birth must release the pool's guard"


@pytest.mark.asyncio
async def test_the_pool_knows_who_is_flying_and_for_how_long():
    pool = Pool()
    assert (len(pool.flying), pool.oldest_s()) == (0, 0)
    async with pool.slot():
        assert len(pool.flying) == 1
        pool.flying[next(iter(pool.flying))] -= 120
        assert pool.oldest_s() >= 120
    assert len(pool.flying) == 0, "a finished turn must leave the flight list"
