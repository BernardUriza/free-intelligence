"""What the provider's own error fields say about a turn.

Five times in five weeks (09-03, 09-08, 09-28, 10-08, 10-10) a provider failure
reached a caller painted as the persona's reply, until someone added its
wording to the rotor's phrase list. The wording was never the signal. The SDK
labels the failure itself: an `AssistantMessage` carries `error` (a closed set
of kinds), the `ResultMessage` carries `is_error` and the failing call's HTTP
status, and a `RateLimitEvent` says when a rejected window reopens.

This module reads those fields and answers the two questions that follow. Did a
CREDENTIAL fail, so the rotor should cool its slot and try the next one? And if
not, did the PROVIDER fail, so the caller gets an error frame instead of an
error sentence dressed as an answer? The phrase list stays in `credentials.py`
as the fallback for a CLI too old to label anything.
"""

import time
from dataclasses import dataclass
from typing import Any

CREDENTIAL_KINDS = frozenset({"authentication_failed", "billing_error", "rate_limit"})
CREDENTIAL_STATUS = frozenset({401, 402, 403, 429})


@dataclass
class Envelope:
    kind: str | None = None
    status: int | None = None
    said: str | None = None
    resets_at: float | None = None

    def took(self, message: Any) -> bool:
        """Read one backend message. True when it was an error notice, which is
        not part of the answer and must not stream as text."""
        name = type(message).__name__
        if name == "RateLimitEvent":
            info = getattr(message, "rate_limit_info", None)
            if getattr(info, "status", None) == "rejected":
                self.resets_at = getattr(info, "resets_at", None)
            return True
        if name == "ResultMessage":
            self.status = getattr(message, "api_error_status", None)
            return False
        kind = getattr(message, "error", None) if name == "AssistantMessage" else None
        if not kind:
            return False
        self.kind = str(kind)
        blocks = getattr(message, "content", None) or []
        self.said = "".join(getattr(block, "text", "") or "" for block in blocks) or self.said
        return True

    def fault(self) -> dict[str, Any] | None:
        """What rides the result, or None for a turn the provider did not fail."""
        if self.kind is None and self.status is None and self.resets_at is None:
            return None
        return {"kind": self.kind, "status": self.status, "resets_at": self.resets_at}


def _unspent(usage: dict[str, Any] | None) -> bool:
    return not any(v for v in (usage or {}).values() if isinstance(v, (int, float)))


def credential_failed(result: Any) -> bool:
    """A labelled credential failure on a turn that spent nothing. Both halves:
    a turn that did real work and THEN hit a limit is not replayed on the next
    slot, because its caller already read the first half."""
    fault = result.fault or {}
    labelled = fault.get("kind") in CREDENTIAL_KINDS or fault.get("status") in CREDENTIAL_STATUS
    return labelled and _unspent(result.usage)


def cooldown_s(result: Any) -> float | None:
    """How long the provider says the window stays shut, when it said."""
    resets_at = (result.fault or {}).get("resets_at")
    return None if resets_at is None else max(0.0, float(resets_at) - time.time())


def provider_error(result: Any) -> dict[str, Any] | None:
    """The error frame for a failure the rotor did not absorb, or None."""
    fault = result.fault or {}
    if fault.get("kind") is None and fault.get("status") is None:
        return None
    return {"type": "error", "error": "provider_error", "kind": fault.get("kind"),
            "status": fault.get("status"), "detail": result.error or ""}
