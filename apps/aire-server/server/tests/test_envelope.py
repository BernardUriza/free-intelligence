"""The rotor reads the provider's own label, not its wording.

Five times in five weeks a provider failure reached a caller as the persona's
reply until someone added its sentence to `LIMIT_PHRASE`. These tests use
sentences that list has never seen: only the label can rotate them.
"""

import asyncio
import time
from dataclasses import dataclass, field
from types import SimpleNamespace
from typing import Any

import pytest

from aire.engine import envelope
from aire.engine.contract import TurnResult, TurnSpec
from aire.engine.core import Engine
from aire.engine.credentials import Rotor, limit_hit
from aire.engine.drain import drain

ZERO = {"input_tokens": 0, "output_tokens": 0}
UNSEEN = "The fuel gauge reads empty in a dialect nobody wrote a regex for."
FULL_ENV = {"CLAUDE_CODE_OAUTH_TOKEN": "a", "CLAUDE_CODE_OAUTH_TOKEN_BACKUP": "b",
            "ANTHROPIC_API_KEY_FALLBACK": "c"}


@dataclass
class TextBlock:
    text: str


@dataclass
class AssistantMessage:
    content: list[Any]
    model: str = "claude-haiku-4-5"
    error: str | None = None
    usage: dict[str, Any] | None = None
    message_id: str | None = None


@dataclass
class ResultMessage:
    usage: dict[str, Any] = field(default_factory=lambda: dict(ZERO))
    subtype: str = "success"
    is_error: bool = False
    api_error_status: int | None = None
    total_cost_usd: float = 0.0
    session_id: str = "s"


@dataclass
class RateLimitEvent:
    rate_limit_info: Any


class Client:
    def __init__(self, *messages: Any) -> None:
        self.messages = messages

    async def receive_response(self):
        for message in self.messages:
            yield message


async def _drained(*messages: Any) -> list[dict]:
    return [event async for event in drain(Client(*messages))]


@pytest.mark.asyncio
async def test_a_labelled_error_message_never_streams_as_the_answer():
    events = await _drained(AssistantMessage([TextBlock(UNSEEN)], error="rate_limit"),
                            ResultMessage(is_error=True, api_error_status=429))
    assert [e["type"] for e in events] == ["result"], "the error sentence was painted as text"
    result = events[0]["result"]
    assert result.text == "" and result.error == UNSEEN
    assert result.fault == {"kind": "rate_limit", "status": 429, "resets_at": None}


@pytest.mark.asyncio
async def test_a_healthy_turn_carries_no_fault_and_streams_as_before():
    events = await _drained(AssistantMessage([TextBlock("hola")]),
                            ResultMessage(usage={"input_tokens": 4, "output_tokens": 2}))
    assert [e["type"] for e in events] == ["text", "result"]
    assert events[-1]["result"].fault is None and events[-1]["result"].error is None


@pytest.mark.asyncio
async def test_a_rejected_window_says_when_it_reopens():
    opens = time.time() + 1800
    info = SimpleNamespace(status="rejected", resets_at=opens)
    events = await _drained(RateLimitEvent(info), AssistantMessage([TextBlock(UNSEEN)], error="rate_limit"),
                            ResultMessage(is_error=True))
    assert 1700 < envelope.cooldown_s(events[-1]["result"]) <= 1800


def test_the_label_burns_a_slot_the_phrase_list_would_have_missed():
    assert not limit_hit(UNSEEN, ZERO), "the fixture must be a wording the regex does not know"
    for fault in ({"kind": "authentication_failed"}, {"kind": "billing_error"}, {"status": 403}):
        assert envelope.credential_failed(TurnResult(text="", error=UNSEEN, usage=ZERO, fault=fault))


def test_a_turn_that_did_real_work_is_never_replayed():
    spent = {"input_tokens": 900, "output_tokens": 300}
    assert not envelope.credential_failed(TurnResult(text="half a book", usage=spent, fault={"kind": "rate_limit"}))


def test_a_server_side_failure_is_an_error_frame_not_a_rotation():
    failed = TurnResult(text="", error="Overloaded", usage=ZERO, fault={"kind": "server_error", "status": 529})
    assert not envelope.credential_failed(failed)
    frame = envelope.provider_error(failed)
    assert (frame["error"], frame["kind"], frame["status"]) == ("provider_error", "server_error", 529)
    assert envelope.provider_error(TurnResult(text="fine")) is None


def _engine_with(results: list[TurnResult], monkeypatch) -> tuple[Engine, list[str]]:
    engine, used, drains = Engine(session_store=object()), [], iter(results)
    engine.rotor = Rotor(FULL_ENV)

    async def client_for(project, session, spec, slot=None):
        engine.slot_of[f"{project}/{session}"] = slot
        used.append(slot.name)
        return SimpleNamespace(query=_noop), asyncio.Lock()

    async def fake_drain(_client):
        yield {"type": "result", "result": next(drains)}

    monkeypatch.setattr(engine, "_client_for", client_for)
    monkeypatch.setattr(engine, "_retire", _noop)
    monkeypatch.setattr("aire.engine.turn.drain", fake_drain)
    monkeypatch.setattr("aire.engine.turn.send_turn", _noop)
    return engine, used


async def _noop(*_a, **_k) -> None:
    return None


async def _turn(engine: Engine) -> list[dict]:
    return [ev async for ev in engine.run_stream("proj", "sess", "hi", TurnSpec(mode="complete"))]


@pytest.mark.asyncio
async def test_an_unseen_wording_rotates_on_its_label_and_cools_until_the_reset(monkeypatch):
    burned = TurnResult(text="", error=UNSEEN, usage=ZERO,
                        fault={"kind": "rate_limit", "status": 429, "resets_at": time.time() + 120})
    good = TurnResult(text="OK", usage={"output_tokens": 3})
    engine, used = _engine_with([burned, good], monkeypatch)
    events = await _turn(engine)
    assert [e["type"] for e in events] == ["result"] and events[0]["result"].text == "OK"
    assert used == ["claude/oauth/primary", "claude/oauth/backup"]
    assert engine.rotor.cooling_names() == ["claude/oauth/primary"]
    assert engine.rotor.retry_after_s() <= 120, "the provider's reset must beat the 1h default"


@pytest.mark.asyncio
async def test_a_provider_failure_reaches_the_caller_as_an_error_frame(monkeypatch):
    failed = TurnResult(text="", error="Overloaded", usage=ZERO, fault={"kind": "server_error", "status": 529})
    engine, used = _engine_with([failed], monkeypatch)
    events = await _turn(engine)
    assert [e["type"] for e in events] == ["result", "error"]
    assert events[1]["error"] == "provider_error"
    assert used == ["claude/oauth/primary"] and engine.rotor.cooling_names() == []
