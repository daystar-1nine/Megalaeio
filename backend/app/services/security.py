from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import timedelta
from functools import wraps
from typing import Callable

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from flask import current_app, jsonify, request
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models import (
    EventCoordinatorAssignment,
    Role,
    RolePermission,
    User,
    UserRole,
    UserSession,
)
from app.models.base import utc_now

_ph = PasswordHasher()

SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


def hash_password(plain_password: str) -> str:
    return _ph.hash(plain_password)


def verify_password(password_hash: str, plain_password: str) -> bool:
    try:
        return _ph.verify(password_hash, plain_password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_session(user: User) -> tuple[str, str, UserSession]:
    raw_token = secrets.token_urlsafe(32)
    csrf_token = secrets.token_urlsafe(32)
    lifetime = timedelta(hours=current_app.config.get("SESSION_LIFETIME_HOURS", 24))
    session = UserSession(
        user_id=user.id,
        token_hash=hash_token(raw_token),
        csrf_token=csrf_token,
        expires_at=utc_now() + lifetime,
    )
    db.session.add(session)
    db.session.flush()
    return raw_token, csrf_token, session


def set_session_cookies(response, raw_token: str, csrf_token: str) -> None:
    cookie_name = current_app.config["SESSION_COOKIE_NAME"]
    max_age = int(current_app.config.get("SESSION_LIFETIME_HOURS", 24)) * 3600
    secure = bool(current_app.config.get("SESSION_COOKIE_SECURE", False))
    samesite = current_app.config.get("SESSION_COOKIE_SAMESITE", "Lax")

    response.set_cookie(
        cookie_name,
        raw_token,
        max_age=max_age,
        httponly=True,
        secure=secure,
        samesite=samesite,
        path="/",
    )
    # Readable CSRF token cookie for convenience; still validated strictly against DB session.
    response.set_cookie(
        "megaleio_csrf",
        csrf_token,
        max_age=max_age,
        httponly=False,
        secure=secure,
        samesite=samesite,
        path="/",
    )


def clear_session_cookies(response) -> None:
    cookie_name = current_app.config["SESSION_COOKIE_NAME"]
    response.delete_cookie(cookie_name, path="/")
    response.delete_cookie("megaleio_csrf", path="/")


def load_current_session() -> tuple[User | None, UserSession | None]:
    # Cache on `request` (strictly request-scoped) rather than `g` (app-context-scoped)
    # so multiple requests sharing an app context never leak authentication state.
    if getattr(request, "_megaleio_auth_loaded", False):
        return request._megaleio_current_user, request._megaleio_current_session

    request._megaleio_auth_loaded = True
    request._megaleio_current_user = None
    request._megaleio_current_session = None

    cookie_name = current_app.config["SESSION_COOKIE_NAME"]
    raw_token = request.cookies.get(cookie_name)
    if not raw_token:
        return None, None

    token_digest = hash_token(raw_token)
    stmt = (
        select(UserSession)
        .options(
            joinedload(UserSession.user)
            .joinedload(User.role_links)
            .joinedload(UserRole.role)
            .joinedload(Role.permission_links)
            .joinedload(RolePermission.permission)
        )
        .where(UserSession.token_hash == token_digest)
    )
    session = db.session.execute(stmt).unique().scalar_one_or_none()
    if session is None:
        return None, None
    if session.revoked_at is not None or session.expires_at <= utc_now():
        return None, None
    if session.user is None or not session.user.is_active:
        return None, None

    request._megaleio_current_user = session.user
    request._megaleio_current_session = session
    return session.user, session


def get_current_user() -> User | None:
    user, _ = load_current_session()
    return user


def get_current_session() -> UserSession | None:
    _, session = load_current_session()
    return session


def verify_csrf_if_needed() -> bool:
    if request.method in SAFE_METHODS:
        return True
    session = get_current_session()
    if session is None:
        return True
    header_token = request.headers.get("X-CSRF-Token", "").strip()
    if not header_token:
        return False
    return hmac.compare_digest(header_token, session.csrf_token)


def get_assigned_event_ids(user: User) -> set[str]:
    rows = db.session.execute(
        select(EventCoordinatorAssignment.event_id).where(
            EventCoordinatorAssignment.user_id == user.id
        )
    ).scalars().all()
    return set(rows)


def error_response(code: str, message: str, status: int, details: dict | list | None = None):
    payload: dict = {
        "error": {
            "code": code,
            "message": message,
        }
    }
    if details is not None:
        payload["error"]["details"] = details
    return jsonify(payload), status


def require_auth(fn: Callable) -> Callable:
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if user is None:
            return error_response(
                "authentication_required",
                "Please sign in to access this resource.",
                401,
            )
        if not verify_csrf_if_needed():
            return error_response(
                "invalid_csrf_token",
                "Security token is missing or invalid. Please refresh and try again.",
                403,
            )
        return fn(*args, **kwargs)

    return wrapper


def require_permission(*perm_codes: str) -> Callable:
    def decorator(fn: Callable) -> Callable:
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = get_current_user()
            if user is None:
                return error_response(
                    "authentication_required",
                    "Please sign in to access this resource.",
                    401,
                )
            if not verify_csrf_if_needed():
                return error_response(
                    "invalid_csrf_token",
                    "Security token is missing or invalid. Please refresh and try again.",
                    403,
                )
            user_perms = user.permissions
            if not any(code in user_perms for code in perm_codes):
                return error_response(
                    "forbidden",
                    "You do not have permission to perform this action.",
                    403,
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def client_ip() -> str:
    trusted = int(current_app.config.get("TRUSTED_PROXIES", 0))
    if trusted > 0:
        forwarded = request.headers.get("X-Forwarded-For", "")
        if forwarded:
            parts = [p.strip() for p in forwarded.split(",") if p.strip()]
            if parts:
                return parts[0][:64]
    return (request.remote_addr or "unknown")[:64]


def check_origin_allowed() -> bool:
    """Defense-in-depth Origin check on unauthenticated auth mutations."""
    origin = request.headers.get("Origin")
    if not origin:
        return True
    allowed = set(current_app.config.get("CORS_ORIGINS", []))
    # Also permit same-host requests (e.g., proxied through Next.js rewrites).
    host_origin = f"{request.scheme}://{request.host}"
    return origin.rstrip("/") in allowed or origin.rstrip("/") == host_origin.rstrip("/")
