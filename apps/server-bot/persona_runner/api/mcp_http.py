"""La puerta MCP-sobre-HTTP de las tools de memoria — para el agente que corre en AIRE.

La etapa 2 dejó a la persona con 2 de sus 10 tools de memoria: las in-process no
viajan al droplet, y el droplet no puede tocar el Postgres de Khimeras (no tiene
— ni tendrá — su credencial). Este endpoint cierra el hueco al revés: las tools
se quedan AQUÍ, donde viven las credenciales, y el agente remoto las llama por
HTTPS. AIRE sólo cablea la URL (`remote_tools`, aire-server #48, con el origen
de este runner en su allowlist); el SDK del droplet habla MCP streamable HTTP.

Tres decisiones que cargan peso:

- **Stateless a propósito.** Cada POST es un JSON-RPC completo (initialize /
  tools/list / tools/call); no se emite MCP-Session-Id. Sin estado no hay
  réplica equivocada ni sesión que expirar.
- **La identidad no viene del modelo NI del droplet: viene de la fila durable**
  que `aire_route` publica bajo el lock de la casita (`engine/aire_principal`).
  La casita llega en la URL — la parte del path la eligió este runner al armar
  el spec, no el agente. Sin fila viva → la tool contesta error, jamás adivina.
- **El bearer es de este runner para este runner** (`RUNNER_MCP_TOKEN`): viaja
  en el spec que mandamos a AIRE y vuelve en cada llamada. Sin token en el env,
  la puerta entera es 404 — apagada, no abierta.

Las tools son EXACTAMENTE las de `mcp_tools/` (mismos objetos SdkMcpTool, mismo
ContextVar de principal) — cero forks de lógica entre la ruta local y la remota.
"""

from __future__ import annotations

import os
from collections.abc import Awaitable, Callable, Iterable
from typing import Any

import structlog
from fastapi import APIRouter, Request, Response
from fi_runner.bearer import bearer_matches
from fi_runner.mcp_http import serve_mcp, text_result

from persona_runner.engine import aire_principal
from persona_runner.mcp_tools import PERSONA_MEMORY_SERVER_NAME, PERSONA_MEMORY_TOOLS, TOOL_PACKS
from persona_runner.mcp_tools.turn_context import bind_turn_principal, reset_turn_principal

log = structlog.get_logger()
router = APIRouter()

SERVER_VERSION = "2.0.0"
_TOOLS = {t.name: t for t in PERSONA_MEMORY_TOOLS}


def _token() -> str:
    return os.environ.get("RUNNER_MCP_TOKEN", "").strip()


def _authorized(request: Request) -> bool:
    return bearer_matches(request.headers.get("authorization"), [_token()])


def _tools_list(tools: Iterable[Any]) -> list[dict[str, Any]]:
    from persona_runner.mcp_tools.tooldef import build_input_schema

    return [{"name": t.name, "description": t.description, "inputSchema": build_input_schema(t)} for t in tools]


async def _tools_call(casita: str, params: dict[str, Any]) -> dict[str, Any]:
    tool = _TOOLS.get(str(params.get("name")))
    if tool is None:
        return text_result(f"unknown tool {params.get('name')!r}", error=True)
    principal = await aire_principal.lookup(casita)
    if principal is None:
        return text_result("no live turn principal for this casita — the turn window is closed", error=True)
    token = bind_turn_principal(user_id=principal.user_id, channel_id=principal.channel_id, agent_id=principal.agent_id)
    try:
        out = await tool.handler(dict(params.get("arguments") or {}))
    except Exception:
        log.exception("mcp_http_tool_failed", casita=casita, tool=tool.name)
        return text_result(f"{tool.name} failed server-side", error=True)
    finally:
        reset_turn_principal(token)
    return {"content": out.get("content", []), "isError": bool(out.get("is_error"))}


async def _pack_call(pack: str, params: dict[str, Any]) -> dict[str, Any]:
    """A pack tool reads public data: no principal to bind, nothing to leak."""
    tool = next((t for t in TOOL_PACKS[pack] if t.name == params.get("name")), None)
    if tool is None:
        return text_result(f"unknown tool {params.get('name')!r}", error=True)
    try:
        out = await tool.handler(dict(params.get("arguments") or {}))
    except Exception:
        log.exception("mcp_http_tool_failed", pack=pack, tool=tool.name)
        return text_result(f"{tool.name} failed server-side", error=True)
    return {"content": out.get("content", []), "isError": bool(out.get("is_error"))}


@router.post("/mcp/packs/{pack}")
async def mcp_pack_endpoint(pack: str, request: Request) -> Response:
    if pack not in TOOL_PACKS:
        return Response(status_code=404)
    return await _serve(request, pack, TOOL_PACKS[pack], lambda params: _pack_call(pack, params))


@router.post("/mcp/{casita}")
async def mcp_endpoint(casita: str, request: Request) -> Response:
    return await _serve(
        request, PERSONA_MEMORY_SERVER_NAME, _TOOLS.values(), lambda params: _tools_call(casita, params)
    )


async def _serve(
    request: Request,
    server: str,
    tools: Iterable[Any],
    call: Callable[[dict[str, Any]], Awaitable[dict[str, Any]]],
) -> Response:
    if not _authorized(request):
        # 404 on purpose: an unauthenticated caller learns nothing about the
        # surface, and an unset token means the whole door does not exist.
        return Response(status_code=404)
    return await serve_mcp(
        request, server_name=server, tools=_tools_list(tools), call=call, server_version=SERVER_VERSION
    )
