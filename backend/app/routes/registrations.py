from __future__ import annotations

from flask import Blueprint, jsonify, request
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models import Registration, Team
from app.schemas import parse_json_body
from app.schemas.registration import CreateRegistrationSchema
from app.services.audit import record_audit
from app.services.rate_limit import rate_limit
from app.services.registration import RegistrationError, submit_registration
from app.services.security import error_response, get_current_user, require_auth
from app.services.serialization import serialize_registration

bp = Blueprint("registrations", __name__, url_prefix="/api/registrations")


@bp.post("")
@require_auth
@rate_limit("create_registration", max_requests=20, window_seconds=300)
def create_registration():
    user = get_current_user()
    parsed, errors = parse_json_body(CreateRegistrationSchema)
    if errors:
        return error_response(
            "validation_error",
            "Please review the registration form fields.",
            400,
            errors,
        )

    idempotency_key = request.headers.get("Idempotency-Key")
    try:
        body, status_code, replayed = submit_registration(
            user=user,
            payload=parsed.model_dump(mode="json"),
            idempotency_key=idempotency_key,
        )
    except RegistrationError as exc:
        return error_response(exc.code, exc.message, exc.status, exc.details)

    resp = jsonify(body)
    if replayed:
        resp.headers["X-Idempotent-Replay"] = "true"
    return resp, status_code


@bp.get("/mine")
@require_auth
def my_registrations():
    user = get_current_user()
    stmt = (
        select(Registration)
        .options(
            joinedload(Registration.event),
            joinedload(Registration.team).joinedload(Team.members),
            joinedload(Registration.payments),
            joinedload(Registration.ticket),
        )
        .where(Registration.user_id == user.id)
        .order_by(Registration.submitted_at.desc())
    )
    rows = db.session.execute(stmt).unique().scalars().all()
    return jsonify(
        {
            "registrations": [
                serialize_registration(
                    r,
                    include_event=True,
                    include_team=True,
                    include_payments=True,
                    include_ticket=True,
                )
                for r in rows
            ]
        }
    )


@bp.get("/<reference_code>")
@require_auth
def get_registration_by_reference(reference_code: str):
    user = get_current_user()
    stmt = (
        select(Registration)
        .options(
            joinedload(Registration.event),
            joinedload(Registration.team).joinedload(Team.members),
            joinedload(Registration.payments),
            joinedload(Registration.ticket),
        )
        .where(Registration.reference_code == reference_code.strip().upper())
    )
    reg = db.session.execute(stmt).unique().scalar_one_or_none()
    if reg is None:
        return error_response("not_found", "Registration reference not found.", 404)

    is_owner = reg.user_id == user.id
    is_admin = user.has_permission("registrations:manage")
    if not (is_owner or is_admin):
        return error_response("forbidden", "You do not have access to this registration.", 403)

    return jsonify(
        {
            "registration": serialize_registration(
                reg,
                include_event=True,
                include_team=True,
                include_payments=True,
                include_ticket=True,
            )
        }
    )


@bp.post("/<reference_code>/cancel")
@require_auth
def cancel_own_registration(reference_code: str):
    user = get_current_user()
    reg = db.session.execute(
        select(Registration).where(Registration.reference_code == reference_code.strip().upper())
    ).scalar_one_or_none()
    if reg is None:
        return error_response("not_found", "Registration reference not found.", 404)
    if reg.user_id != user.id and not user.has_permission("registrations:manage"):
        return error_response("forbidden", "You cannot cancel this registration.", 403)
    if reg.status == "cancelled":
        return error_response("already_cancelled", "This registration is already cancelled.", 409)
    if reg.ticket and reg.ticket.status == "used":
        return error_response(
            "already_checked_in",
            "Cannot cancel a registration that has already been checked in.",
            409,
        )

    reg.status = "cancelled"
    if reg.ticket and reg.ticket.status == "active":
        reg.ticket.status = "revoked"
    record_audit(
        action="registration.cancelled",
        target_type="registration",
        target_id=reg.id,
        actor=user,
        meta={"reference_code": reg.reference_code},
    )
    db.session.commit()
    return jsonify({"registration": serialize_registration(reg, include_event=True)})
