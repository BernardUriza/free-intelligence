"""The fixed shared bearer: every verdict, the non-ASCII header that used to 500, and the FastAPI gate."""

from __future__ import annotations

import pytest

from fi_runner.bearer import BearerVerdict, bearer_matches, check_bearer, require_bearer, token_matches

TOKEN = "s3cret"


@pytest.mark.parametrize(
    ("header", "accepted", "verdict"),
    [
        (f"Bearer {TOKEN}", [TOKEN], BearerVerdict.OK),
        (f"Bearer {TOKEN}", ["old", TOKEN], BearerVerdict.OK),
        ("Bearer wrong", [TOKEN], BearerVerdict.INVALID),
        ("Bearer ", [TOKEN], BearerVerdict.INVALID),
        (TOKEN, [TOKEN], BearerVerdict.MISSING),
        (f"bearer {TOKEN}", [TOKEN], BearerVerdict.MISSING),
        (None, [TOKEN], BearerVerdict.MISSING),
        (f"Bearer {TOKEN}", [], BearerVerdict.UNCONFIGURED),
        (f"Bearer {TOKEN}", ["", ""], BearerVerdict.UNCONFIGURED),
        ("Bearer café", [TOKEN], BearerVerdict.INVALID),
        ("Bearer café", ["café"], BearerVerdict.OK),
    ],
)
def test_check_bearer(header, accepted, verdict):
    assert check_bearer(header, accepted) is verdict


def test_a_non_ascii_token_is_compared_instead_of_raising():
    assert token_matches("Ã©", [TOKEN]) is False


def test_an_unconfigured_gate_is_closed_for_the_boolean_check():
    assert bearer_matches(f"Bearer {TOKEN}", []) is False
    assert bearer_matches(f"Bearer {TOKEN}", [TOKEN]) is True


def test_an_empty_token_never_matches_an_empty_presentation():
    assert token_matches("", [""]) is False


fastapi = pytest.importorskip("fastapi")


@pytest.mark.parametrize(
    ("header", "status", "detail"),
    [
        (None, 401, "Missing bearer token"),
        ("Bearer wrong", 401, "Invalid token"),
        ("Bearer café", 401, "Invalid token"),
    ],
)
def test_require_bearer_answers_401(header, status, detail):
    with pytest.raises(fastapi.HTTPException) as raised:
        require_bearer(header, [TOKEN])
    assert (raised.value.status_code, raised.value.detail) == (status, detail)


def test_require_bearer_refuses_when_unset_by_default():
    with pytest.raises(fastapi.HTTPException) as raised:
        require_bearer(f"Bearer {TOKEN}", [], unconfigured_detail="Runner auth token not configured")
    assert (raised.value.status_code, raised.value.detail) == (503, "Runner auth token not configured")


def test_require_bearer_can_stay_open_when_unset():
    assert require_bearer(None, [], when_unset="open") is BearerVerdict.UNCONFIGURED


def test_require_bearer_passes_a_configured_token():
    assert require_bearer(f"Bearer {TOKEN}", [TOKEN]) is BearerVerdict.OK


def test_require_bearer_rejects_an_unknown_mode():
    with pytest.raises(ValueError):
        require_bearer(None, [TOKEN], when_unset="maybe")
