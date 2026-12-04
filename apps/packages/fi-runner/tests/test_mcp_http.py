"""fi_runner.mcp_http answers contracts/mcp-http-vectors.json, and its FastAPI door returns 202 for a notification."""

from __future__ import annotations

import asyncio
import json
from pathlib import Path

import pytest

from fi_runner.mcp_http import handle_jsonrpc, serve_mcp, text_result

VECTORS = json.loads(
    (
        Path(__file__).resolve().parents[1] / "contracts" / "mcp-http-vectors.json"
    ).read_text("utf-8")
)


async def _echo(params):
    if params.get("name") != "echo":
        return text_result(f"unknown tool {params.get('name')!r}", error=True)
    return text_result(params["arguments"]["text"])


def _answer(body, call=_echo):
    return asyncio.run(
        handle_jsonrpc(
            body,
            server_name=VECTORS["server"]["name"],
            tools=VECTORS["tools"],
            call=call,
            server_version=VECTORS["server"]["version"],
        )
    )


@pytest.mark.parametrize("case", VECTORS["cases"], ids=lambda c: c["name"])
def test_vector(case):
    assert _answer(case["request"]) == case["response"]


def test_a_failing_tool_answers_an_internal_error_without_its_message():
    async def boom(params):
        raise RuntimeError("secret detail")

    body = {"jsonrpc": "2.0", "id": 12, "method": "tools/call", "params": {"name": "x"}}
    assert _answer(body, call=boom) == {
        "jsonrpc": "2.0",
        "id": 12,
        "error": {"code": -32603, "message": "the tool failed"},
    }


def test_a_synchronous_tool_call_is_accepted():
    body = {"jsonrpc": "2.0", "id": 9, "method": "tools/call", "params": {}}
    assert (
        _answer(body, call=lambda params: text_result("sync"))["result"]["content"][0][
            "text"
        ]
        == "sync"
    )


fastapi = pytest.importorskip("fastapi")


class _Request:
    def __init__(self, raw: bytes):
        self.raw = raw

    async def json(self):
        return json.loads(self.raw)


def _serve(raw: bytes):
    return asyncio.run(
        serve_mcp(_Request(raw), server_name="demo", tools=VECTORS["tools"], call=_echo)
    )


def test_serve_acks_a_notification_with_202():
    assert (
        _serve(b'{"jsonrpc": "2.0", "method": "notifications/initialized"}').status_code
        == 202
    )


def test_serve_answers_json():
    response = _serve(b'{"jsonrpc": "2.0", "id": 1, "method": "ping"}')
    assert (response.media_type, json.loads(response.body)) == (
        "application/json",
        {"jsonrpc": "2.0", "id": 1, "result": {}},
    )


def test_serve_answers_invalid_json_with_invalid_request():
    assert json.loads(_serve(b"{not json").body)["error"]["code"] == -32600
