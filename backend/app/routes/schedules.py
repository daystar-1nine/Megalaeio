from __future__ import annotations

from flask import Blueprint, jsonify, request
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models import Registration, ScheduleEntry
from app.services.security import get_current_user, require_auth
from app.services.serialization import serialize_schedule_entry

bp = Blueprint("schedules", __name__, url_prefix="/api/schedules")


@bp.get("")
def public_schedules():
    day = (request.args.get("day") or "").strip()
    stmt = (
        select(ScheduleEntry)
        .options(joinedload(ScheduleEntry.event), joinedload(ScheduleEntry.venue))
        .where(ScheduleEntry.is_published.is_(True))
        .order_by(ScheduleEntry.day_date.asc(), ScheduleEntry.start_time.asc())
    )
    rows = db.session.execute(stmt).unique().scalars().all()
    if day:
        rows = [r for r in rows if r.day_date.isoformat() == day]
    return jsonify({"entries": [serialize_schedule_entry(r) for r in rows]})


@bp.get("/personal")
@require_auth
def personal_schedule():
    user = get_current_user()
    event_ids = db.session.execute(
        select(Registration.event_id).where(
            Registration.user_id == user.id,
            Registration.status.in_(["pending", "awaiting_payment", "confirmed"]),
        )
    ).scalars().all()
    if not event_ids:
        return jsonify({"entries": [], "registered_event_count": 0})

    rows = db.session.execute(
        select(ScheduleEntry)
        .options(joinedload(ScheduleEntry.event), joinedload(ScheduleEntry.venue))
        .where(
            ScheduleEntry.is_published.is_(True),
            ScheduleEntry.event_id.in_(set(event_ids)),
        )
        .order_by(ScheduleEntry.day_date.asc(), ScheduleEntry.start_time.asc())
    ).unique().scalars().all()
    return jsonify(
        {
            "entries": [serialize_schedule_entry(r) for r in rows],
            "registered_event_count": len(set(event_ids)),
        }
    )
