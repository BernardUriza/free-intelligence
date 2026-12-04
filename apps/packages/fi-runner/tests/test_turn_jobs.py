"""fi_runner.turn_jobs against a fake persona-runner: every way waiting on a ticket ends, and the event tail."""

from __future__ import annotations

import asyncio
import time

import httpx

from fi_runner.turn_jobs import JobPoll, poll_turn_job, tail_turn_job

JOB = "http://runner/v1/turn/jobs/j1"


def _poll(handler, **kwargs) -> JobPoll:
    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await poll_turn_job(
                client,
                JOB,
                {},
                deadline=time.monotonic() + kwargs.pop("budget", 5),
                retry_delay_s=0,
                **kwargs,
            )

    return asyncio.run(run())


def _answers(*responses):
    queue = list(responses)

    def handler(request):
        item = queue.pop(0)
        if isinstance(item, Exception):
            raise item
        return item

    return handler


def test_pending_then_done_returns_the_body():
    done = {"status": "done", "response": {"text": "hola"}}
    got = _poll(
        _answers(
            httpx.Response(200, json={"status": "running"}),
            httpx.Response(200, json=done),
        )
    )
    assert got == JobPoll("done", body=done, http_status=200)


def test_the_wait_is_sent_and_capped_by_the_deadline():
    seen = []

    def handler(request):
        seen.append(request.url.params["wait_s"])
        return httpx.Response(200, json={"status": "done"})

    _poll(handler, wait_s=50, budget=3)
    assert seen == ["3"]


def test_404_means_the_runner_lost_the_turn():
    assert _poll(_answers(httpx.Response(404))).status == "vanished"


def test_another_status_is_refused_with_its_code():
    assert _poll(_answers(httpx.Response(503, text="busy"))) == JobPoll(
        "refused", http_status=503, detail="busy"
    )


def test_a_non_json_or_non_object_body_is_invalid():
    assert _poll(_answers(httpx.Response(200, text="<html>"))).status == "invalid"
    assert _poll(_answers(httpx.Response(200, json=[1]))).status == "invalid"


def test_transient_errors_retry_until_the_cap():
    boom = httpx.ConnectError("down")
    retried = []
    got = _poll(_answers(boom, boom, boom), max_transient=3, on_retry=retried.append)
    assert (got.status, got.detail, len(retried)) == ("unreachable", "ConnectError", 2)


def test_a_success_resets_the_transient_count():
    boom = httpx.ReadTimeout("slow")
    done = httpx.Response(200, json={"status": "done"})
    pending = httpx.Response(200, json={"status": "running"})
    assert (
        _poll(_answers(boom, boom, pending, boom, boom, done), max_transient=3).status
        == "done"
    )


def test_a_non_transient_error_stops_at_once():
    got = _poll(
        _answers(httpx.RemoteProtocolError("bad")),
        is_transient=lambda e: isinstance(e, httpx.TimeoutException),
    )
    assert got.status == "unreachable"


def test_a_spent_deadline_expires_without_asking():
    assert _poll(_answers(), budget=0) == JobPoll("expired")


def test_tail_follows_events_reconnects_from_the_last_id_and_stops_at_done():
    seen_ids = []
    streams = [
        'id: 1\ndata: {"type": "tool_call"}\n\nid: 2\ndata: {"type": "text", "text": "a"}\n\n',
        'id: 3\ndata: {"type": "text", "text": "b"}\n\nevent: done\ndata: {}\n\n',
    ]

    def handler(request):
        seen_ids.append(request.headers["Last-Event-ID"])
        return httpx.Response(200, text=streams.pop(0))

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return [
                e async for e in tail_turn_job(client, JOB, {}, reconnect_delay_s=0)
            ]

    events = asyncio.run(run())
    assert [e["type"] for e in events] == ["tool_call", "text", "text"]
    assert seen_ids == ["0", "2"]


def test_tail_ends_on_a_non_200():
    async def run():
        transport = httpx.MockTransport(lambda request: httpx.Response(404))
        async with httpx.AsyncClient(transport=transport) as client:
            return [
                e async for e in tail_turn_job(client, JOB, {}, reconnect_delay_s=0)
            ]

    assert asyncio.run(run()) == []
