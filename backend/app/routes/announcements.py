from __future__ import annotations

from flask import Blueprint, jsonify
from sqlalchemy import or_, select

from app.extensions import db
from app.models import Announcement, Registration
from app.services.security import get_current_user, require_auth
from app.services.serialization import serialize_announcement

bp = Blueprint("announcements", __name__, url_prefix="/api/announcements")


@bp.get("/feed")
@require_auth
def participant_announcements():
    user = get_current_user()
    my_event_ids = set(
        db.session.execute(
            select(Registration.event_id).where(
                Registration.user_id == user.id,
                Registration.status != "cancelled",
            )
        ).scalars().all()
    )
    filters = [Announcement.audience.in_(["all", "participants"])]
    if my_event_ids:
        filters.append(Announcement.event_id.in_(my_event_ids))

    rows = db.session.execute(
        select(Announcement)
        .where(Announcement.status == "published", or_(*filters))
        .order_by(Announcement.published_at.desc(), Announcement.created_at.desc())
    ).scalars().all()
    return jsonify({"announcements": [serialize_announcement(a) for a in rows]})
