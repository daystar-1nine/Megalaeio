from __future__ import annotations

from flask import Blueprint, current_app, jsonify
from sqlalchemy import text

from app.extensions import db

bp = Blueprint("health", __name__, url_prefix="/api")


@bp.get("/health")
def health_check():
    db_ok = True
    try:
        db.session.execute(text("SELECT 1"))
    except Exception:
        db_ok = False
        db.session.rollback()

    status_code = 200 if db_ok else 503
    return (
        jsonify(
            {
                "status": "ok" if db_ok else "degraded",
                "database": "connected" if db_ok else "unavailable",
                "environment": current_app.config["ENV_NAME"],
                "payment_provider": current_app.config["PAYMENT_PROVIDER"],
                "tickets_enabled": bool(current_app.config["TICKETS_ENABLED"]),
                "event_timezone": current_app.config["EVENT_TIMEZONE"],
            }
        ),
        status_code,
    )
