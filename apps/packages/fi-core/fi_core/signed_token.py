"""Signed tokens: a JSON payload, its expiry and purpose, sealed with HMAC-SHA256.

``<base64url(json)>.<hex hmac>``, unpadded. ``exp`` (and ``pur`` when a purpose is given) ride
inside the payload; ``bind`` is mixed into the MAC without travelling, so a token can be tied to
a value the verifier already holds (an appointment's start time) and dies when that value moves.
fi-php's ``FreeIntelligence\\Security\\SignedToken`` produces the same bytes; both are held to
``contracts/signed-token-vectors.json``.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
from typing import Any

PURPOSE = "pur"
EXPIRES = "exp"


def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _mac(key: str, body: str, bind: str) -> str:
    message = body if not bind else f"{body}|{bind}"
    return hmac.new(key.encode("utf-8"), message.encode("utf-8"), hashlib.sha256).hexdigest()


def sign(
    payload: dict[str, Any],
    key: str,
    *,
    expires_at: int,
    purpose: str | None = None,
    bind: str = "",
) -> str:
    """Seal ``payload`` until ``expires_at`` (epoch seconds) for ``purpose``."""
    if not key:
        raise ValueError("a signed token needs a key")
    sealed = {**payload, EXPIRES: int(expires_at)}
    if purpose is not None:
        sealed[PURPOSE] = purpose
    body = _b64(json.dumps(sealed, separators=(",", ":"), ensure_ascii=False).encode("utf-8"))
    return f"{body}.{_mac(key, body, bind)}"


def verify(
    token: str,
    key: str,
    *,
    purpose: str | None = None,
    bind: str = "",
    now: float | None = None,
) -> dict[str, Any] | None:
    """The payload (with ``exp`` and ``pur``) if the seal holds, the purpose matches and it has not
    expired; ``None`` otherwise. ``now=0`` checks the seal alone."""
    if not key or not isinstance(token, str) or token.count(".") != 1:
        return None
    body, mac = token.split(".")
    try:
        expected = _mac(key, body, bind)
    except UnicodeEncodeError:
        return None
    if not hmac.compare_digest(mac.encode("utf-8"), expected.encode("ascii")):
        return None
    try:
        payload = json.loads(_unb64(body))
    except (ValueError, UnicodeDecodeError):
        return None
    if not isinstance(payload, dict) or payload.get(PURPOSE) != purpose:
        return None
    expires = payload.get(EXPIRES)
    if not isinstance(expires, int) or expires < (time.time() if now is None else now):
        return None
    return payload
