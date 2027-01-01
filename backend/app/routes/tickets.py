from __future__ import annotations

import io

import qrcode
import qrcode.image.svg
from flask import Blueprint, Response, current_app, jsonify
from sqlalchemy import select

from app.extensions import db
from app.models import Registration, Ticket
from app.schemas import parse_json_body
from app.schemas.content import IssueTicketSchema
from app.services.security import error_response, get_current_user, require_auth, require_permission
from app.services.serialization import serialize_ticket
from app.services.ticket import (
    TicketError,
    derive_ticket_token,
    is_registration_ticket_eligible,
    issue_ticket_for_registration,
    revoke_ticket,
)

bp = Blueprint("tickets", __name__, url_prefix="/api/tickets")


@bp.post("/issue")
@require_auth
def issue_ticket():
    user = get_current_user()
    parsed, errors = parse_json_body(IssueTicketSchema)
    if errors:
        return error_response("validation_error", "Invalid ticket request.", 400, errors)

    reg = db.session.get(Registration, parsed.registration_id)
    if reg is None:
        return error_response("not_found", "Registration not found.", 404)
    if reg.user_id != user.id and not user.has_permission("tickets:manage"):
        return error_response("forbidden", "You do not have permission to access this ticket.", 403)

    try:
        ticket, raw_token = issue_ticket_for_registration(reg, actor=user)
    except TicketError as exc:
        return error_response(exc.code, exc.message, exc.status, exc.extra)

    return jsonify({"ticket": serialize_ticket(ticket, raw_token=raw_token)}), 200


@bp.get("/mine")
@require_auth
def my_tickets():
    user = get_current_user()
    rows = db.session.execute(
        select(Ticket, Registration)
        .join(Registration, Ticket.registration_id == Registration.id)
        .where(Registration.user_id == user.id)
        .order_by(Ticket.issued_at.desc())
    ).all()
    items = []
    for ticket, reg in rows:
        raw = None
        if current_app.config.get("TICKETS_ENABLED", False) and ticket.status == "active":
            raw = derive_ticket_token(ticket.id, ticket.token_nonce, reg.id)
        items.append(
            {
                **serialize_ticket(ticket, raw_token=raw),
                "reference_code": reg.reference_code,
                "event_name": reg.event.name if reg.event else None,
                "event_slug": reg.event.slug if reg.event else None,
            }
        )
    return jsonify(
        {
            "tickets_enabled": bool(current_app.config.get("TICKETS_ENABLED", False)),
            "tickets": items,
        }
    )


@bp.get("/<ticket_id>/qr.svg")
@require_auth
def ticket_qr_svg(ticket_id: str):
    """Returns an SVG QR code encoding ONLY the unpredictable opaque token (zero PII)."""
    user = get_current_user()
    ticket = db.session.get(Ticket, ticket_id)
    if ticket is None:
        return error_response("not_found", "Ticket not found.", 404)
    reg = db.session.get(Registration, ticket.registration_id)
    if reg is None or (reg.user_id != user.id and not user.has_permission("tickets:manage")):
        return error_response("forbidden", "You do not have access to this ticket.", 403)
    if not current_app.config.get("TICKETS_ENABLED", False):
        return error_response("tickets_disabled", "QR tickets are not enabled.", 503)
    if ticket.status != "active":
        return error_response("ticket_inactive", f"Ticket is {ticket.status}.", 409)

    raw_token = derive_ticket_token(ticket.id, ticket.token_nonce, reg.id)
    img = qrcode.make(raw_token, image_factory=qrcode.image.svg.SvgPathImage, border=2)
    buf = io.BytesIO()
    img.save(buf)
    return Response(buf.getvalue(), mimetype="image/svg+xml", headers={"Cache-Control": "no-store"})


@bp.get("/eligibility/<registration_id>")
@require_auth
def ticket_eligibility(registration_id: str):
    user = get_current_user()
    reg = db.session.get(Registration, registration_id)
    if reg is None:
        return error_response("not_found", "Registration not found.", 404)
    if reg.user_id != user.id and not user.has_permission("tickets:manage"):
        return error_response("forbidden", "Access denied.", 403)
    eligible, reason = is_registration_ticket_eligible(reg)
    return jsonify({"eligible": eligible, "reason": reason})


@bp.post("/<ticket_id>/revoke")
@require_permission("tickets:manage")
def revoke_ticket_endpoint(ticket_id: str):
    user = get_current_user()
    ticket = db.session.get(Ticket, ticket_id)
    if ticket is None:
        return error_response("not_found", "Ticket not found.", 404)
    try:
        updated = revoke_ticket(ticket, actor=user)
    except TicketError as exc:
        return error_response(exc.code, exc.message, exc.status)
    return jsonify({"ticket": serialize_ticket(updated)})
