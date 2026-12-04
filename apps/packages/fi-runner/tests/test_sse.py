"""fi_runner.sse reads the turn core's takeSseFrames reads, and the edge cases of the SSE spec."""

from __future__ import annotations

import asyncio
from pathlib import Path

from fi_runner.sse import SseFrame, aiter_frames, iter_frames

FIXTURE = (
    Path(__file__).resolve().parents[2]
    / "free-intelligence-core"
    / "contracts"
    / "fixtures"
    / "turno-real.sse"
)


def test_the_real_turn_cuts_into_the_frames_core_reads():
    frames = list(iter_frames(FIXTURE.read_text("utf-8").splitlines()))
    assert [f.json()["type"] for f in frames] == ["open", "text", "result", "done"]


def test_multiline_data_joins_with_newline_and_fields_are_kept():
    frames = list(iter_frames(["id: 7", "event: tick", "data: a", "data:b", ""]))
    assert frames == [SseFrame("a\nb", "tick", "7")]


def test_comments_and_empty_frames_yield_nothing():
    assert list(iter_frames([": keep-alive", "", "", "event: x", ""])) == []


def test_a_frame_open_at_end_of_stream_is_delivered():
    assert [f.data for f in iter_frames(["data: {}", "\r"])] == ["{}"]
    assert [f.data for f in iter_frames(["data: last"])] == ["last"]


def test_json_is_none_for_a_non_json_payload():
    assert SseFrame("not json").json() is None


def test_the_async_variant_matches_the_sync_one():
    lines = FIXTURE.read_text("utf-8").splitlines()

    async def source():
        for line in lines:
            yield line

    async def collect():
        return [f async for f in aiter_frames(source())]

    assert asyncio.run(collect()) == list(iter_frames(lines))
