"""Server-sent events framing: turn a stream of lines into the frames they carry.

The Python twin of ``@free-intelligence/core``'s ``takeSseFrames``; both read
``free-intelligence-core/contracts/fixtures/turno-real.sse`` identically. A frame ends at a
blank line, its ``data:`` lines join with ``\\n``, and a frame still open when the stream
ends is delivered rather than dropped.
"""

from __future__ import annotations

import json
from collections.abc import AsyncIterable, Iterable, Iterator
from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class SseFrame:
    data: str
    event: str | None = None
    id: str | None = None

    def json(self) -> Any:
        """The payload parsed as JSON, or ``None`` when it is not JSON (a keep-alive, a partial)."""
        try:
            return json.loads(self.data)
        except ValueError:
            return None


@dataclass
class _Builder:
    data: list[str] = field(default_factory=list)
    event: str | None = None
    id: str | None = None

    def feed(self, raw: str) -> SseFrame | None:
        line = raw.rstrip("\r\n")
        if line == "":
            return self.flush()
        name, _, value = line.partition(":")
        if value.startswith(" "):
            value = value[1:]
        if name == "data":
            self.data.append(value)
        elif name == "event":
            self.event = value
        elif name == "id":
            self.id = value
        return None

    def flush(self) -> SseFrame | None:
        frame = (
            SseFrame("\n".join(self.data), self.event, self.id) if self.data else None
        )
        self.data, self.event, self.id = [], None, None
        return frame


def iter_frames(lines: Iterable[str]) -> Iterator[SseFrame]:
    """Frames from lines without their terminators, the way ``str.splitlines`` gives them."""
    builder = _Builder()
    for line in lines:
        if frame := builder.feed(line):
            yield frame
    if frame := builder.flush():
        yield frame


async def aiter_frames(lines: AsyncIterable[str]):
    """Frames from an async line stream, such as ``httpx.Response.aiter_lines()``."""
    builder = _Builder()
    async for line in lines:
        if frame := builder.feed(line):
            yield frame
    if frame := builder.flush():
        yield frame
