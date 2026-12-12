"""The images a turn hands to the external engine, kept on the volume and served back by signed URL.

AIRE takes an image only by reference (an https URL on its host allowlist); the signed token is the whole credential.
"""

from __future__ import annotations

import base64
import os
import re
import time
import uuid
from pathlib import Path

from fastapi import APIRouter, HTTPException, Response
from fi_core import signed_token

router = APIRouter()

PURPOSE = "chat-image"
TTL_SECONDS = 60 * 60
EXTENSIONS = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif"}
MEDIA_TYPES = {ext: media_type for media_type, ext in EXTENSIONS.items()}
_ID_RE = re.compile(r"^[0-9a-f]{32}$")


def _secret() -> str:
    return os.environ.get("OG118_MCP_TOKEN", "").strip()


def _public_url() -> str:
    return os.environ.get("OG118_PUBLIC_URL", "").strip().rstrip("/")


def available() -> bool:
    return bool(_secret() and _public_url())


def root() -> Path:
    default = Path(os.getenv("FI_RAG_STORE_PATH", "/opt/fi/data/fi_rag_store.h5")).parent / "chat-images"
    return Path(os.getenv("OG118_CHAT_IMAGES_PATH", default))


def _prune(folder: Path, now: float) -> None:
    for path in folder.glob("*.*"):
        try:
            if now - path.stat().st_mtime > TTL_SECONDS:
                path.unlink()
        except FileNotFoundError:
            continue


def shelve(images: list[dict], *, now: float | None = None) -> list[dict]:
    """Store each ``{media_type, data}`` image and return the Anthropic URL-source blocks that name it."""
    moment = now if now is not None else time.time()
    folder = root()
    folder.mkdir(parents=True, exist_ok=True)
    _prune(folder, moment)
    blocks = []
    for image in images:
        image_id = uuid.uuid4().hex
        ext = EXTENSIONS[image["media_type"]]
        (folder / f"{image_id}.{ext}").write_bytes(base64.b64decode(image["data"]))
        token = signed_token.sign(
            {"img": image_id, "ext": ext}, _secret(), expires_at=int(moment + TTL_SECONDS), purpose=PURPOSE
        )
        blocks.append({"type": "image", "source": {"type": "url", "url": f"{_public_url()}/chat-images/{token}"}})
    return blocks


@router.get("/chat-images/{token}")
def serve(token: str) -> Response:
    payload = signed_token.verify(token, _secret(), purpose=PURPOSE)
    image_id = str((payload or {}).get("img", ""))
    ext = str((payload or {}).get("ext", ""))
    if not _ID_RE.match(image_id) or ext not in MEDIA_TYPES:
        raise HTTPException(status_code=404, detail="not found")
    path = root() / f"{image_id}.{ext}"
    if not path.is_file():
        raise HTTPException(status_code=404, detail="not found")
    return Response(path.read_bytes(), media_type=MEDIA_TYPES[ext], headers={"Cache-Control": "private, no-store"})
