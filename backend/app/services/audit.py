from __future__ import annotations

from app.extensions import db
from app.models import AuditLog, User
from app.services.security import client_ip

SENSITIVE_KEYS = {
    "password",
    "password_hash",
    "token",
    "raw_token",
    "token_hash",
    "token_nonce",
    "csrf_token",
    "secret",
    "webhook_secret",
    "authorization",
}


def _sanitize_meta(meta: dict | None) -> dict | None:
    if meta is None:
        return None
    clean: dict = {}
    for key, value in meta.items():
        if str(key).lower() in SENSITIVE_KEYS:
            clean[key] = "[REDACTED]"
        elif isinstance(value, dict):
            clean[key] = _sanitize_meta(value)
        elif isinstance(value, (str, int, float, bool)) or value is None:
            clean[key] = value
        elif isinstance(value, list):
            clean[key] = [str(v)[:200] for v in value[:50]]
        else:
            clean[key] = str(value)[:200]
    return clean


def record_audit(
    action: str,
    target_type: str,
    target_id: str | None = None,
    actor: User | None = None,
    meta: dict | None = None,
) -> None:
    entry = AuditLog(
        actor_user_id=actor.id if actor else None,
        actor_email=actor.email if actor else None,
        action=action[:100],
        target_type=target_type[:60],
        target_id=str(target_id)[:64] if target_id is not None else None,
        meta=_sanitize_meta(meta),
        ip_address=client_ip(),
    )
    db.session.add(entry)
