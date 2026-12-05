"""A daemon stop names the turns it cuts.

A background turn survives a dropped socket, not a restart. After the restart
its status reads `running: false`, the same as a turn that finished, so before
this nobody could tell a book that ended from a book cut in half by a deploy.
"""

import asyncio

import pytest

from aire import deps
from aire.engine.core import Engine


class FakeClient:
    closed = False

    async def __aexit__(self, *_exc) -> None:
        self.closed = True


@pytest.fixture
def engine(monkeypatch, tmp_path):
    monkeypatch.setattr("aire.engine.core.WORKSPACES", tmp_path)
    eng = Engine(session_store=None)
    monkeypatch.setattr(deps, "_engine", eng)
    return eng


@pytest.fixture
def said(monkeypatch):
    lines: list[str] = []
    monkeypatch.setattr(deps, "append", lines.append)
    return lines


@pytest.mark.asyncio
async def test_a_background_turn_cut_by_a_stop_is_named_in_the_log(engine, said):
    engine.detached.launch("books/ants", lambda: asyncio.sleep(3600))
    await deps.shut_down()
    assert any("TURN-CUT books/ants" in line for line in said), said
    engine.detached._tasks["books/ants"].cancel()


@pytest.mark.asyncio
async def test_a_stop_closes_every_pooled_client_so_its_transcript_flushes(engine, said):
    client = FakeClient()
    engine.pool.clients["p/s"] = client
    await deps.shut_down()
    assert client.closed
    assert deps._engine is None


@pytest.mark.asyncio
async def test_an_idle_stop_says_nothing(engine, said):
    await deps.shut_down()
    assert said == [], "a quiet stop must not write alarm lines"


@pytest.mark.asyncio
async def test_a_stop_before_the_first_turn_is_a_no_op(monkeypatch, said):
    monkeypatch.setattr(deps, "_engine", None)
    await deps.shut_down()
    assert said == []
