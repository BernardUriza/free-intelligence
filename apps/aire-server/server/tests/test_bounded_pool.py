"""A socket that goes silent without closing, and a pool that must not wait on it.

The real case (2026-12-28): Azure cut the Postgres under the daemon. No reset
reached the client, so every query waited forever, `asyncio.wait_for` around a
query never returned, and the door answered nobody for nine minutes. These run
against a real Postgres through a relay that can stop passing bytes, because the
defect lives in how the driver hands a connection back and a mock has no driver.
"""

import asyncio
import time

import pytest
import pytest_asyncio

from aire import bounded_pool, db


class Relay:
    """Forwards to the real database until `frozen`, then swallows every byte
    while keeping both sockets open: a route that died without telling anyone."""

    frozen = False

    async def _pump(self, reader, writer):
        try:
            while data := await reader.read(65536):
                if not self.frozen:
                    writer.write(data)
                    await writer.drain()
        except (ConnectionError, asyncio.CancelledError):
            pass

    async def _serve(self, reader, writer):
        up_reader, up_writer = await asyncio.open_connection(self.host, self.port)
        await asyncio.gather(self._pump(reader, up_writer), self._pump(up_reader, writer))

    async def start(self) -> str:
        from urllib.parse import urlsplit

        real = urlsplit(db.dsn())
        self.host, self.port = real.hostname, real.port or 5432
        self.server = await asyncio.start_server(self._serve, "127.0.0.1", 0)
        mine = self.server.sockets[0].getsockname()[1]
        return real._replace(netloc=f"{real.username}:{real.password}@127.0.0.1:{mine}").geturl()


@pytest_asyncio.fixture()
async def relay(monkeypatch):
    monkeypatch.setattr(bounded_pool, "CONNECT_TIMEOUT_S", 1.0)
    monkeypatch.setattr(bounded_pool, "COMMAND_TIMEOUT_S", 1.0)
    relay = Relay()
    relay.dsn = await relay.start()
    yield relay
    relay.server.close()


async def _seconds(awaitable) -> tuple[float, BaseException | None]:
    started = time.monotonic()
    try:
        await awaitable
    except BaseException as exc:  # noqa: BLE001 - the failure is the measurement
        return time.monotonic() - started, exc
    return time.monotonic() - started, None


@pytest.mark.asyncio
async def test_a_query_on_a_silent_socket_fails_inside_its_bounds(relay):
    pool = await bounded_pool.open_pool(relay.dsn, min_size=1, max_size=2)
    assert await pool.fetch("select 1")
    relay.frozen = True

    took, error = await _seconds(asyncio.wait_for(pool.fetch("select 2"), 8))

    assert isinstance(error, TimeoutError)
    assert took < 4, f"the query outlived both bounds and waited {took:.1f}s for the outer cut"


@pytest.mark.asyncio
async def test_the_pool_heals_itself_once_the_route_is_back(relay):
    pool = await bounded_pool.open_pool(relay.dsn, min_size=1, max_size=2)
    relay.frozen = True
    await _seconds(pool.fetch("select 1"))
    relay.frozen = False

    took, error = await _seconds(pool.fetch("select 2"))

    assert error is None, "the dead connection was handed out again"
    assert took < 1


@pytest.mark.asyncio
async def test_expiring_spares_the_next_caller_every_idle_dead_connection(relay):
    pool = await bounded_pool.open_pool(relay.dsn, min_size=2, max_size=2)
    relay.frozen = True
    await bounded_pool.expire_all()
    relay.frozen = False

    took, error = await _seconds(pool.fetch("select 1"))

    assert error is None and took < 1, "an idle connection from before the outage was reused"
