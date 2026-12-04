"""A stateless MCP server over HTTP: the JSON-RPC a service answers so a remote agent can call its tools.

Every POST is a complete request (``initialize``, ``tools/list``, ``tools/call``, ``ping``); no
``MCP-Session-Id`` is issued, so there is no session to expire and no wrong replica to land on. A
notification (no ``id``) is acknowledged with 202 and no body. Who may call, and which tools a URL
exposes, stay with the consumer; this module only speaks the protocol. FastAPI is imported lazily
by ``serve_mcp``.
"""

from __future__ import annotations

import inspect
import json
import logging
from collections.abc import Awaitable, Callable, Iterable
from typing import Any

PROTOCOL_VERSION = "2025-06-18"
METHOD_NOT_FOUND = -32601
INVALID_REQUEST = -32600
INVALID_PARAMS = -32602
INTERNAL_ERROR = -32603

log = logging.getLogger(__name__)

ToolCall = Callable[[dict[str, Any]], "dict[str, Any] | Awaitable[dict[str, Any]]"]


def text_result(text: str, *, error: bool = False) -> dict[str, Any]:
    """A ``tools/call`` result carrying one text block."""
    return {"content": [{"type": "text", "text": text}], "isError": error}


def rpc_result(id_: Any, result: dict[str, Any]) -> dict[str, Any]:
    return {"jsonrpc": "2.0", "id": id_, "result": result}


def rpc_error(id_: Any, code: int, message: str) -> dict[str, Any]:
    return {"jsonrpc": "2.0", "id": id_, "error": {"code": code, "message": message}}


async def handle_jsonrpc(
    body: Any,
    *,
    server_name: str,
    tools: Iterable[dict[str, Any]],
    call: ToolCall,
    server_version: str = "1.0.0",
) -> dict[str, Any] | None:
    """Answer one JSON-RPC request; ``None`` means it was a notification and gets no body.

    ``tools`` are the ``tools/list`` entries (``name``, ``description``, ``inputSchema``);
    ``call`` receives the ``tools/call`` params and returns a result such as ``text_result``.
    """
    if not isinstance(body, dict):
        return rpc_error(None, INVALID_REQUEST, "the body must be a JSON-RPC object")
    method, id_ = body.get("method"), body.get("id")
    if id_ is None:
        return None
    if method == "initialize":
        return rpc_result(
            id_,
            {
                "protocolVersion": PROTOCOL_VERSION,
                "capabilities": {"tools": {}},
                "serverInfo": {"name": server_name, "version": server_version},
            },
        )
    if method == "tools/list":
        return rpc_result(id_, {"tools": list(tools)})
    if method == "tools/call":
        params = body.get("params") or {}
        if not isinstance(params, dict):
            return rpc_error(id_, INVALID_PARAMS, "params must be an object")
        try:
            result = call(params)
            if inspect.isawaitable(result):
                result = await result
        except Exception:
            log.exception("mcp tools/call failed on %s", server_name)
            return rpc_error(id_, INTERNAL_ERROR, "the tool failed")
        return rpc_result(id_, result)
    if method == "ping":
        return rpc_result(id_, {})
    return rpc_error(id_, METHOD_NOT_FOUND, f"method {method!r} not supported")


async def serve_mcp(
    request: Any,
    *,
    server_name: str,
    tools: Iterable[dict[str, Any]],
    call: ToolCall,
    server_version: str = "1.0.0",
) -> Any:
    """``handle_jsonrpc`` behind a FastAPI ``Request``: 202 for a notification, JSON otherwise.

    Authorize before calling it; an unauthorized caller should get the consumer's 404.
    """
    from fastapi import Response

    try:
        body = await request.json()
    except ValueError:
        body = None
    answer = await handle_jsonrpc(
        body,
        server_name=server_name,
        tools=tools,
        call=call,
        server_version=server_version,
    )
    if answer is None:
        return Response(status_code=202)
    return Response(content=json.dumps(answer), media_type="application/json")
