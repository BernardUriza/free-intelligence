from __future__ import annotations

import base64
import os

import chat_images
import pytest
from fastapi import HTTPException

PNG = base64.b64encode(b"\x89PNG fake bytes").decode()


@pytest.fixture(autouse=True)
def _env(monkeypatch, tmp_path):
    monkeypatch.setenv("OG118_MCP_TOKEN", "test-secret")
    monkeypatch.setenv("OG118_PUBLIC_URL", "https://og118-api.example.io")
    monkeypatch.setenv("OG118_CHAT_IMAGES_PATH", str(tmp_path))


def _token(block: dict) -> str:
    return block["source"]["url"].rsplit("/", 1)[1]


def test_a_shelved_image_is_served_back_with_its_media_type() -> None:
    (block,) = chat_images.shelve([{"media_type": "image/png", "data": PNG}])
    resp = chat_images.serve(_token(block))
    assert resp.body == base64.b64decode(PNG)
    assert resp.media_type == "image/png"


def test_a_tampered_token_is_a_404() -> None:
    (block,) = chat_images.shelve([{"media_type": "image/png", "data": PNG}])
    with pytest.raises(HTTPException) as exc:
        token = _token(block)
        chat_images.serve(token[:-1] + ("a" if token[-1] != "a" else "b"))
    assert exc.value.status_code == 404


def test_an_expired_token_is_a_404() -> None:
    (block,) = chat_images.shelve([{"media_type": "image/png", "data": PNG}], now=1_000.0)
    with pytest.raises(HTTPException) as exc:
        chat_images.serve(_token(block))
    assert exc.value.status_code == 404


def test_a_file_capsule_signed_with_the_same_secret_does_not_open_an_image() -> None:
    from background_jobs import sign_capsule

    capsule = sign_capsule("test-secret", sub="u", conversation_id="c", corpus_id=None)
    with pytest.raises(HTTPException) as exc:
        chat_images.serve(capsule)
    assert exc.value.status_code == 404


def test_shelving_prunes_images_older_than_the_ttl(tmp_path) -> None:
    stale = tmp_path / ("a" * 32 + ".png")
    stale.write_bytes(b"old")
    os.utime(stale, (1_000, 1_000))
    chat_images.shelve([{"media_type": "image/png", "data": PNG}], now=1_000 + chat_images.TTL_SECONDS + 1)
    assert not stale.exists()
