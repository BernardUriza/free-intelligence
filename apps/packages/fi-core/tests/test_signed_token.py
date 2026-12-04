"""fi_core.signed_token produces and judges contracts/signed-token-vectors.json, the bytes fi-php shares."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from fi_core.signed_token import sign, verify

VECTORS = json.loads(
    (Path(__file__).resolve().parents[1] / "contracts" / "signed-token-vectors.json").read_text("utf-8")
)
KEY = VECTORS["key"]


@pytest.mark.parametrize("case", VECTORS["sign"], ids=lambda c: c["name"])
def test_sign_vector(case):
    token = sign(
        case["payload"], KEY, expires_at=case["expires_at"], purpose=case.get("purpose"), bind=case.get("bind", "")
    )
    assert token == case["token"]


@pytest.mark.parametrize("case", VECTORS["verify"], ids=lambda c: c["name"])
def test_verify_vector(case):
    got = verify(case["token"], KEY, purpose=case.get("purpose"), bind=case.get("bind", ""), now=case["now"])
    assert (got is not None) == case["valid"]


def test_a_verified_token_returns_its_payload_with_expiry_and_purpose():
    token = sign({"id": 7}, KEY, expires_at=100, purpose="cita")
    assert verify(token, KEY, purpose="cita", now=50) == {"id": 7, "exp": 100, "pur": "cita"}


def test_another_key_never_verifies():
    assert verify(sign({"id": 7}, KEY, expires_at=100), "other", now=0) is None


def test_signing_without_a_key_is_refused():
    with pytest.raises(ValueError):
        sign({}, "", expires_at=1)
