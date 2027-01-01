from __future__ import annotations

from flask import Blueprint, jsonify, request
from sqlalchemy import func, select
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models import CheckIn, Event, Registration, Ticket
from app.schemas import parse_json_body
from app.schemas.content import CheckInScanSchema
from app.services.rate_limit import rate_limit
from app.services.security import error_response, get_current_user, require_permission
from app.services.serialization import serialize_check_in, serialize_registration, serialize_ticket
from app.services.ticket import TicketError, perform_atomic_check_in

bp = Blueprint("check_in", __name__, url_prefix="/api/check-in")


@bp.post("/scan")
@require_permission("check_in:perform")
@rate_limit("checkin_scan", max_requests=120, window_seconds=60)
def scan_or_check_in():
    staff_user = get_current_user()
    parsed, errors = parse_json_body(CheckInScanSchema)
    if errors:
        return error_response("validation_error", "Invalid check-in request.", 400, errors)

    try:
        check_in, reg, ticket = perform_atomic_check_in(
            staff_user=staff_user,
            token=parsed.token,
            reference_code=parsed.reference_code,
            event_id=parsed.event_id,
            notes=parsed.notes,
        )
    except TicketError as exc:
        return error_response(exc.code, exc.message, exc.status, exc.extra)

    return (
        jsonify(
            {
                "status": "checked_in",
                "check_in": serialize_check_in(check_in),
                "registration": serialize_registration(reg, include_event=True),
                "ticket": serialize_ticket(ticket),
            }
        ),
        200,
    )


@bp.get("/lookup")
@require_permission("registrations:lookup_checkin", "check_in:perform")
def manual_lookup():
    q = (request.args.get("q") or "").strip()
    if len(q) < 3:
        return error_response("query_too_short", "Enter at least 3 characters to search.", 400)

    pattern = f"%{q}%"
    stmt = (
        select(Registration)
        .options(joinedload(Registration.event), joinedload(Registration.ticket).joinedload(Ticket.check_in))
        .where(
            (Registration.reference_code.ilike(pattern))
            | (Registration.participant_name.ilike(pattern))
            | (Registration.participant_email.ilike(pattern))
        )
        .order_by(Registration.submitted_at.desc())
        .limit(20)
    )
    rows = db.session.execute(stmt).unique().scalars().all()
    return jsonify(
        {
            "results": [
                {
                    **serialize_registration(r, include_event=True, include_ticket=True),
                    "checked_in": bool(r.ticket and r.ticket.check_in is not None),
                }
                for r in rows
            ]
        }
    )


@bp.get("/report")
@require_permission("check_in:read_report")
def check_in_report():
    total = int(db.session.execute(select(func.count(CheckIn.id))).scalar_one())
    by_event_rows = db.session.execute(
        select(Event.id, Event.name, func.count(CheckIn.id))
        .outerjoin(CheckIn, CheckIn.event_id == Event.id)
        .group_by(Event.id, Event.name)
        .order_by(Event.name.asc())
    ).all()
    recent = db.session.execute(
        select(CheckIn).order_by(CheckIn.checked_in_at.desc()).limit(25)
    ).scalars().all()
    return jsonify(
        {
            "total_check_ins": total,
            "by_event": [
                {"event_id": eid, "event_name": ename, "count": int(cnt)}
                for eid, ename, cnt in by_event_rows
            ],
            "recent": [serialize_check_in(ci) for ci in recent],
        }
    )
