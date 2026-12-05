"""One turn's lifecycle: query, drain, and the two lying-green detections at
the result seam — the budget cut (#23) and the burned credential pool (#31).
The Engine facade delegates here so `core.py` stays inside the 150-line law.

A burned attempt never yields its lying result: the slot cools, the poisoned
client is retired, and the turn retries on the next slot of the same provider
(#53) — each slot gets at most ONE attempt per turn. All slots dry → a real
`credentials_exhausted` error. Red stays red."""

from collections.abc import AsyncIterator
from typing import Any

from .. import spend
from ..agent_sdk import backend_for
from . import attachment_budget, lanes
from .contract import BudgetExceeded, TurnSpec
from .credentials import Slot, limit_hit
from .deadline import TurnStalled, shielded, stalled_event
from .drain import drain, turn_cost, turn_tokens
from .vision import send_turn

_ROTATE: dict[str, Any] = {"type": "_rotate"}


def _all_dry_event(rotor: Any, provider: str) -> dict[str, Any]:
    if provider not in rotor.providers():
        detail = f"no credential slot is armed for provider {provider!r}"
    else:
        detail = (f"every {provider} credential slot is cooling after a usage-limit hit; "
                  f"next probe in {rotor.retry_after_s()}s")
    return {"type": "error", "error": "credentials_exhausted", "detail": detail,
            "provider": provider, "cooling": rotor.cooling_names()}


async def run_turn(engine: Any, project: str, session: str, prompt: str,
                   spec: TurnSpec,
                   attachments: tuple[dict[str, Any], ...] = ()) -> AsyncIterator[dict[str, Any]]:
    """Walk the provider's credential chain until an attempt survives or the
    chain dries. Terminates: every rotation cools one more slot, and `active()`
    skips them. Which chain is the backend's `CREDENTIALS`, never the wire's."""
    provider = backend_for(spec.provider).CREDENTIALS
    while True:
        slot = lanes.pick(engine.rotor, spec.lane, provider)
        if slot is None:
            yield _all_dry_event(engine.rotor, provider)
            return
        # The spend ceiling guards the CARD, so it refuses only turns that would
        # ride a metered slot (blocking a plan turn muted every persona for 16h on 2026-08-25).
        if slot.metered and engine.ledger.exhausted():
            raise BudgetExceeded(engine.ledger.refusal())
        rotated = False
        async for event in _attempt(engine, project, session, prompt, spec, attachments, slot):
            if event is _ROTATE:
                rotated = True
            else:
                yield event
        if not rotated:
            return


async def _account(engine: Any, project: str, session: str,
                   event: dict[str, Any], slot: Slot) -> tuple[bool, float]:
    """Bank this turn twice, for two different questions; return whether the
    client hit its own cap (#23) and what an invited key owes (metered delta only).

    In RAM the ``Ledger`` answers "should this process stop lending the CARD" —
    so only a metered slot's dollars move it (``slot.metered``); in Postgres
    ``aire_spend`` answers "what did AIRE spend this month" and records every
    turn, nominal or not — the one the RAM counter can never answer, because it
    is born at zero on every deploy.

    The dollars are the DELTA, never ``total_cost_usd``, which is the client's
    CUMULATIVE spend: banking it whole would bill the same money once per turn.
    The slot is the one the client was BORN with, not this attempt's — the
    client that spent is the one that pays."""
    delta, spent = engine.ledger.account(f"{project}/{session}", turn_cost(event), slot.metered)
    await spend.bank("engine", project, session, None, delta, slot.metered, turn_tokens(event))
    return spent, delta if slot.metered else 0.0


async def _weigh_under_lock(engine: Any, project: str, session: str,
                            attachments: tuple[dict[str, Any], ...]) -> dict[str, Any] | None:
    """The AUTHORITATIVE session-weight check (#50), run while holding the lock
    that serializes this session's turns — the door's check runs before it, so
    two concurrent turns could both pass there. Here the second one waits for the
    first to land in the store and is weighed with it. Refused BEFORE spending."""
    if not attachments:
        return None
    key = engine.session_key(project, session)
    try:
        await attachment_budget.enforce(key["project_key"], key["session_id"], attachments)
    except attachment_budget.OverBudget as exc:
        return {"type": "error", "error": "attachment_budget", "detail": str(exc)}
    except Exception as exc:  # the store is unreachable: refuse loud, never guess the weight
        return {"type": "error", "error": "attachment_budget",
                "detail": f"session attachment budget unreadable: {type(exc).__name__}"}
    return None


async def _serve(engine: Any, project: str, session: str, prompt: str,
                 attachments: tuple[dict[str, Any], ...], client: Any, born_with: Slot,
                 state: dict[str, Any]) -> AsyncIterator[dict[str, Any]]:
    """The part that runs UNDER the session lock: weigh, send, drain. `state`
    tells the caller whether the client spent its cap or hit a usage limit. The
    notice is the result's TEXT for Claude (a lying success) and its ERROR for
    Codex (a `turn.failed` whose message names the limit) — same predicate."""
    if (refusal := await _weigh_under_lock(engine, project, session, attachments)) is not None:
        yield refusal
        return
    state["dirty"] = True
    await send_turn(client, prompt, attachments)
    async for event in drain(client):
        if event.get("type") == "result":
            state["spent"], billed = await _account(engine, project, session, event, born_with)
            event = {**event, "metered": born_with.metered, "billed_usd": billed}
            result = event["result"]
            notice = result.error or result.text
            if limit_hit(notice, result.usage):
                state["notice"] = notice
                continue
        yield event
    state["dirty"] = False
    if state["spent"]:
        yield engine.ledger.cut_event()


async def _attempt(engine: Any, project: str, session: str, prompt: str,
                   spec: TurnSpec, attachments: tuple[dict[str, Any], ...],
                   slot: Slot) -> AsyncIterator[dict[str, Any]]:
    key = f"{project}/{session}"
    # A pooled client binds mode/tools/model at birth; a turn that asks for a
    # different shape must not be answered by the old one in silence (#38).
    await engine._rebind(project, session, spec)
    state: dict[str, Any] = {"spent": False, "notice": None, "dirty": False}
    born_with = slot
    try:
        client, lock = await engine._client_for(project, session, spec, slot)
        born_with = engine.slot_of.get(key, slot)
        async with lock:
            async for event in _serve(engine, project, session, prompt, attachments, client, born_with, state):
                yield event
    except TurnStalled as exc:
        state["dirty"] = True
        yield stalled_event(exc)
    finally:
        if state["spent"] or state["dirty"] or state["notice"] is not None:
            await shielded(engine._retire(project, session))
    if state["notice"] is not None:
        engine.rotor.burn(born_with.name, state["notice"])
        yield _ROTATE
