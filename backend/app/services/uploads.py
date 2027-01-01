from __future__ import annotations

import uuid
from pathlib import Path

from flask import current_app
from werkzeug.datastructures import FileStorage

ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_RULEBOOK_EXTENSIONS = {".pdf"}


def _detect_magic_type(header: bytes) -> str | None:
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if header.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WEBP":
        return "webp"
    if header.startswith(b"%PDF-"):
        return "pdf"
    return None


def save_approved_upload(file_storage: FileStorage, kind: str) -> tuple[str | None, str | None]:
    """Validates extension, magic bytes, size, and writes under a random filename.
    SVG files are intentionally rejected to avoid stored XSS vectors.
    """
    if not file_storage or not file_storage.filename:
        return None, "No file was selected."

    ext = Path(file_storage.filename).suffix.lower()
    if kind == "rulebook":
        allowed_exts = ALLOWED_RULEBOOK_EXTENSIONS
        allowed_magic = {"pdf"}
        subfolder = "rulebooks"
    else:
        allowed_exts = ALLOWED_IMAGE_EXTENSIONS
        allowed_magic = {"png", "jpeg", "webp"}
        subfolder = "media"

    if ext not in allowed_exts:
        return None, f"Unsupported file type. Allowed extensions: {', '.join(sorted(allowed_exts))}."

    stream = file_storage.stream
    data = stream.read(current_app.config["MAX_UPLOAD_MB"] * 1024 * 1024 + 1)
    max_bytes = current_app.config["MAX_UPLOAD_MB"] * 1024 * 1024
    if len(data) == 0:
        return None, "Uploaded file is empty."
    if len(data) > max_bytes:
        return None, f"File exceeds the maximum size of {current_app.config['MAX_UPLOAD_MB']} MB."

    detected = _detect_magic_type(data[:16])
    if detected not in allowed_magic:
        return None, "File content does not match the allowed format."

    base_dir = Path(current_app.config["UPLOAD_DIR"]).resolve()
    target_dir = (base_dir / subfolder).resolve()
    if not target_dir.is_relative_to(base_dir):
        return None, "Invalid upload destination."
    target_dir.mkdir(parents=True, exist_ok=True)

    safe_ext = ".jpg" if detected == "jpeg" else f".{detected}"
    filename = f"{uuid.uuid4().hex}{safe_ext}"
    dest = (target_dir / filename).resolve()
    if not dest.is_relative_to(target_dir):
        return None, "Invalid upload path."

    dest.write_bytes(data)
    return f"/uploads/{subfolder}/{filename}", None
