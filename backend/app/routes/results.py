from __future__ import annotations

from flask import Blueprint, jsonify, request
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models import Event, Result
from app.services.serialization import serialize_result

bp = Blueprint("results", __name__, url_prefix="/api/results")


@bp.get("")
def public_results():
    event_slug = (request.args.get("event") or "").strip()
    stmt = (
        select(Result)
        .options(joinedload(Result.event))
        .where(Result.is_published.is_(True))
        .order_by(Result.rank.asc().nulls_last(), Result.published_at.desc())
    )
    if event_slug:
        stmt = stmt.join(Result.event).where(Event.slug == event_slug)
    rows = db.session.execute(stmt).unique().scalars().all()
    return jsonify({"results": [serialize_result(r) for r in rows]})
