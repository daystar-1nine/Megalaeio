from __future__ import annotations

from flask import Blueprint, jsonify
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models import Registration, Team
from app.services.security import error_response, get_assigned_event_ids, get_current_user, require_auth
from app.services.serialization import serialize_team

bp = Blueprint("teams", __name__, url_prefix="/api/teams")


@bp.get("/mine")
@require_auth
def my_teams():
    user = get_current_user()
    rows = db.session.execute(
        select(Team)
        .options(joinedload(Team.members), joinedload(Team.event))
        .where(Team.owner_user_id == user.id)
        .order_by(Team.created_at.desc())
    ).unique().scalars().all()
    return jsonify(
        {
            "teams": [
                {
                    **serialize_team(t),
                    "event_name": t.event.name if t.event else None,
                    "event_slug": t.event.slug if t.event else None,
                }
                for t in rows
            ]
        }
    )


@bp.get("/<team_id>")
@require_auth
def get_team(team_id: str):
    user = get_current_user()
    team = db.session.execute(
        select(Team).options(joinedload(Team.members), joinedload(Team.event)).where(Team.id == team_id)
    ).unique().scalar_one_or_none()
    if team is None:
        return error_response("not_found", "Team not found.", 404)

    allowed = (
        team.owner_user_id == user.id
        or user.has_permission("teams:manage")
        or (
            user.has_permission("teams:read_assigned")
            and team.event_id in get_assigned_event_ids(user)
        )
    )
    if not allowed:
        return error_response("forbidden", "You do not have access to this team.", 403)

    reg = db.session.execute(
        select(Registration.reference_code, Registration.status).where(Registration.team_id == team.id)
    ).first()
    return jsonify(
        {
            "team": {
                **serialize_team(team),
                "event_name": team.event.name if team.event else None,
                "registration_reference": reg.reference_code if reg else None,
                "registration_status": reg.status if reg else None,
            }
        }
    )
