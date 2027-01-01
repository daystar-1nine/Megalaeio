from __future__ import annotations

from flask import Blueprint, jsonify
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import Role, User, UserRole
from app.models.base import utc_now
from app.schemas import parse_json_body
from app.schemas.auth import LoginSchema, ProfileUpdateSchema, SignupSchema
from app.services.audit import record_audit
from app.services.rate_limit import rate_limit
from app.services.security import (
    check_origin_allowed,
    clear_session_cookies,
    create_session,
    error_response,
    get_current_session,
    get_current_user,
    hash_password,
    require_auth,
    set_session_cookies,
    verify_password,
)
from app.services.serialization import serialize_user

bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@bp.post("/signup")
@rate_limit("auth_signup", max_requests=10, window_seconds=300)
def signup():
    if not check_origin_allowed():
        return error_response("forbidden_origin", "Request origin is not permitted.", 403)

    parsed, errors = parse_json_body(SignupSchema)
    if errors:
        return error_response("validation_error", "Please review the highlighted fields.", 400, errors)

    email = parsed.email.strip().lower()
    existing = db.session.execute(select(User.id).where(User.email == email)).scalar_one_or_none()
    if existing is not None:
        return error_response(
            "email_in_use",
            "An account with this email address already exists. Please sign in instead.",
            409,
        )

    participant_role = db.session.execute(
        select(Role).where(Role.name == "participant")
    ).scalar_one_or_none()
    if participant_role is None:
        return error_response(
            "server_misconfigured",
            "Default participant role is missing. Run database seed before accepting signups.",
            500,
        )

    user = User(
        email=email,
        password_hash=hash_password(parsed.password),
        full_name=parsed.full_name,
        college=(parsed.college or "").strip() or None,
        academic_year=(parsed.academic_year or "").strip() or None,
        branch=(parsed.branch or "").strip() or None,
        phone=parsed.phone,
        is_active=True,
    )
    db.session.add(user)
    db.session.flush()
    db.session.add(UserRole(user_id=user.id, role_id=participant_role.id))
    raw_token, csrf_token, _ = create_session(user)
    record_audit(
        action="auth.signup",
        target_type="user",
        target_id=user.id,
        actor=user,
        meta={"email": user.email},
    )
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return error_response("email_in_use", "An account with this email already exists.", 409)

    resp = jsonify({"user": serialize_user(user, include_permissions=True), "csrf_token": csrf_token})
    set_session_cookies(resp, raw_token, csrf_token)
    return resp, 201


@bp.post("/login")
@rate_limit("auth_login", max_requests=15, window_seconds=300)
def login():
    if not check_origin_allowed():
        return error_response("forbidden_origin", "Request origin is not permitted.", 403)

    parsed, errors = parse_json_body(LoginSchema)
    if errors:
        return error_response("validation_error", "Please enter your email and password.", 400, errors)

    email = parsed.email.strip().lower()
    user = db.session.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if user is None or not user.is_active or not verify_password(user.password_hash, parsed.password):
        record_audit(
            action="auth.login_failed",
            target_type="user",
            target_id=email[:64],
            meta={"reason": "invalid_credentials"},
        )
        db.session.commit()
        return error_response(
            "invalid_credentials",
            "Invalid email address or password.",
            401,
        )

    raw_token, csrf_token, _ = create_session(user)
    record_audit(action="auth.login", target_type="user", target_id=user.id, actor=user)
    db.session.commit()

    resp = jsonify({"user": serialize_user(user, include_permissions=True), "csrf_token": csrf_token})
    set_session_cookies(resp, raw_token, csrf_token)
    return resp, 200


@bp.post("/logout")
def logout():
    session = get_current_session()
    user = get_current_user()
    if session is not None:
        session.revoked_at = utc_now()
        record_audit(action="auth.logout", target_type="user", target_id=user.id if user else None, actor=user)
        db.session.commit()
    resp = jsonify({"status": "signed_out"})
    clear_session_cookies(resp)
    return resp, 200


@bp.get("/me")
def me():
    user = get_current_user()
    session = get_current_session()
    if user is None or session is None:
        return jsonify({"user": None, "csrf_token": None}), 200
    return (
        jsonify(
            {
                "user": serialize_user(user, include_permissions=True),
                "csrf_token": session.csrf_token,
            }
        ),
        200,
    )


@bp.patch("/profile")
@require_auth
def update_profile():
    user = get_current_user()
    parsed, errors = parse_json_body(ProfileUpdateSchema)
    if errors:
        return error_response("validation_error", "Please review the profile fields.", 400, errors)

    for field in ("full_name", "college", "academic_year", "branch", "phone"):
        val = getattr(parsed, field)
        if val is not None:
            setattr(user, field, val.strip() or None if field != "full_name" else val.strip())

    record_audit(action="auth.profile_updated", target_type="user", target_id=user.id, actor=user)
    db.session.commit()
    return jsonify({"user": serialize_user(user, include_permissions=True)}), 200
