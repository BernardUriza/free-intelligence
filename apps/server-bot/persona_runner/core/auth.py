"""Bearer auth for every runner endpoint — fail-closed by construction."""

from __future__ import annotations

from fi_runner.bearer import require_bearer

from persona_runner.core import config


def check_auth(authorization: str | None) -> None:
    """Bearer auth check. Fail-closed when the token is unconfigured (503).

    Timing-safe compare: a 401 must not leak the token prefix through response
    latency. An unconfigured runner refuses EVERY request rather than serving
    the SDK (and its OAuth Max credentials) to anyone who finds the FQDN.
    """
    require_bearer(
        authorization,
        [config.RUNNER_AUTH_TOKEN or ""],
        unconfigured_detail="Runner auth token not configured",
    )
