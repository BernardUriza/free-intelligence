"""A fixed shared bearer: the gate a service puts in front of routes only its own peers call.

Stdlib only, so a consumer without the ``auth`` extra can import it; FastAPI is imported
lazily by ``require_bearer``. Auth0 identities live in ``fi_runner.auth``.
"""

from __future__ import annotations

import hmac
from collections.abc import Iterable
from enum import Enum

PREFIX = "Bearer "


class BearerVerdict(Enum):
    OK = "ok"
    UNCONFIGURED = "unconfigured"
    MISSING = "missing"
    INVALID = "invalid"


def token_matches(presented: str, accepted: Iterable[str]) -> bool:
    """Whether ``presented`` is one of ``accepted``, in constant time per token.

    Compared as UTF-8 bytes: ``hmac.compare_digest`` raises ``TypeError`` on a non-ASCII
    ``str``, which turned a garbled header into a 500 instead of a 401.
    """
    given = presented.encode("utf-8")
    matched = False
    for token in accepted:
        if token:
            matched |= hmac.compare_digest(given, token.encode("utf-8"))
    return matched


def check_bearer(authorization: str | None, accepted: Iterable[str]) -> BearerVerdict:
    """Judge an ``Authorization`` header against the configured tokens; empty tokens do not count."""
    tokens = [token for token in accepted if token]
    if not tokens:
        return BearerVerdict.UNCONFIGURED
    if not authorization or not authorization.startswith(PREFIX):
        return BearerVerdict.MISSING
    return BearerVerdict.OK if token_matches(authorization[len(PREFIX) :], tokens) else BearerVerdict.INVALID


def bearer_matches(authorization: str | None, accepted: Iterable[str]) -> bool:
    """True only for a well-formed header carrying a configured token; an unconfigured gate is closed."""
    return check_bearer(authorization, accepted) is BearerVerdict.OK


def require_bearer(
    authorization: str | None,
    accepted: Iterable[str],
    *,
    when_unset: str = "refuse",
    unconfigured_detail: str = "Bearer token not configured",
) -> BearerVerdict:
    """Raise FastAPI's ``HTTPException`` unless the header passes.

    ``when_unset="refuse"`` answers 503 when no token is configured (fail closed);
    ``"open"`` lets the request through, for local development. Returns the verdict.
    """
    from fastapi import HTTPException

    if when_unset not in ("refuse", "open"):
        raise ValueError(f"when_unset must be 'refuse' or 'open', not {when_unset!r}")
    verdict = check_bearer(authorization, accepted)
    if verdict is BearerVerdict.UNCONFIGURED:
        if when_unset == "open":
            return verdict
        raise HTTPException(status_code=503, detail=unconfigured_detail)
    if verdict is BearerVerdict.MISSING:
        raise HTTPException(status_code=401, detail="Missing bearer token")
    if verdict is BearerVerdict.INVALID:
        raise HTTPException(status_code=401, detail="Invalid token")
    return verdict
