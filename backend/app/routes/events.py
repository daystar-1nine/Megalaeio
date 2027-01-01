from __future__ import annotations

from flask import Blueprint, current_app, jsonify, request
from sqlalchemy import func, or_, select
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models import (
    Announcement,
    CoordinatorContact,
    Event,
    EventCategory,
    EventPublicCoordinator,
    FAQItem,
    GalleryItem,
    Registration,
    SiteSetting,
    Sponsor,
)
from app.services.security import error_response
from app.services.serialization import (
    serialize_announcement,
    serialize_category,
    serialize_coordinator_contact,
    serialize_event,
    serialize_faq,
    serialize_gallery_item,
    serialize_sponsor,
)

bp = Blueprint("events", __name__, url_prefix="/api")


@bp.get("/site-info")
def site_info():
    settings_rows = db.session.execute(select(SiteSetting)).scalars().all()
    settings = {row.key: row.value for row in settings_rows}
    return jsonify(
        {
            "event_name": "MEGALEIO 2027",
            "tagline": "Build. Break. Innovate.",
            "institution": "St. John College of Engineering and Management, Palghar",
            "description": "National Level Intercollegiate Technical Event",
            "associated_event": "MEGAHACK 7.0",
            "tracks": ["Software", "Hardware"],
            "start_date": current_app.config["EVENT_START_DATE"],
            "end_date": current_app.config["EVENT_END_DATE"],
            "start_time": current_app.config["EVENT_START_TIME"],
            "timezone": current_app.config["EVENT_TIMEZONE"],
            "prize_pool_notice": "To be announced",
            "payment_provider": current_app.config["PAYMENT_PROVIDER"],
            "tickets_enabled": bool(current_app.config["TICKETS_ENABLED"]),
            "settings": settings,
        }
    )


@bp.get("/events")
def list_events():
    q = (request.args.get("q") or "").strip()
    category_slug = (request.args.get("category") or "").strip()
    status_filter = (request.args.get("status") or "").strip().lower()
    poster_group = (request.args.get("group") or "").strip()

    stmt = (
        select(Event)
        .options(joinedload(Event.category), joinedload(Event.venue))
        .where(Event.is_published.is_(True))
    )

    if q:
        pattern = f"%{q}%"
        stmt = stmt.where(
            or_(
                Event.name.ilike(pattern),
                Event.short_summary.ilike(pattern),
                Event.poster_group.ilike(pattern),
            )
        )
    if category_slug:
        stmt = stmt.join(Event.category).where(EventCategory.slug == category_slug)
    if status_filter in {"tba", "open", "closed", "full"}:
        stmt = stmt.where(Event.registration_status == status_filter)
    if poster_group:
        stmt = stmt.where(Event.poster_group == poster_group)

    stmt = stmt.order_by(Event.display_order.asc(), Event.name.asc())
    events = db.session.execute(stmt).unique().scalars().all()

    counts_rows = db.session.execute(
        select(Registration.event_id, func.count(Registration.id))
        .where(Registration.status.in_(["pending", "awaiting_payment", "confirmed"]))
        .group_by(Registration.event_id)
    ).all()
    counts_map = {eid: int(cnt) for eid, cnt in counts_rows}

    categories = db.session.execute(
        select(EventCategory)
        .where(EventCategory.is_active.is_(True))
        .order_by(EventCategory.display_order.asc(), EventCategory.name.asc())
    ).scalars().all()

    return jsonify(
        {
            "events": [
                serialize_event(ev, include_details=False, active_count=counts_map.get(ev.id, 0))
                for ev in events
            ],
            "categories": [serialize_category(c) for c in categories],
        }
    )


@bp.get("/events/<slug>")
def get_event_detail(slug: str):
    stmt = (
        select(Event)
        .options(
            joinedload(Event.category),
            joinedload(Event.venue),
            joinedload(Event.public_coordinators).joinedload(EventPublicCoordinator.contact),
            joinedload(Event.schedule_entries),
        )
        .where(Event.slug == slug, Event.is_published.is_(True))
    )
    event = db.session.execute(stmt).unique().scalar_one_or_none()
    if event is None:
        return error_response("event_not_found", "Event not found.", 404)

    active_count = int(
        db.session.execute(
            select(func.count(Registration.id)).where(
                Registration.event_id == event.id,
                Registration.status.in_(["pending", "awaiting_payment", "confirmed"]),
            )
        ).scalar_one()
    )
    return jsonify({"event": serialize_event(event, include_details=True, active_count=active_count)})


@bp.get("/contacts")
def public_contacts():
    rows = db.session.execute(
        select(CoordinatorContact)
        .where(CoordinatorContact.is_public.is_(True))
        .order_by(CoordinatorContact.role_type.desc(), CoordinatorContact.display_order.asc())
    ).scalars().all()
    return jsonify(
        {
            "student_coordinators": [
                serialize_coordinator_contact(c) for c in rows if c.role_type == "student"
            ],
            "faculty_coordinators": [
                serialize_coordinator_contact(c) for c in rows if c.role_type == "faculty"
            ],
            "confirmation_notice": (
                "Coordinator contacts listed below are from the supplied event poster and "
                "require institutional confirmation before public production launch."
            ),
        }
    )


@bp.get("/sponsors")
def public_sponsors():
    rows = db.session.execute(
        select(Sponsor)
        .where(Sponsor.is_approved.is_(True))
        .order_by(Sponsor.display_order.asc(), Sponsor.name.asc())
    ).scalars().all()
    return jsonify({"sponsors": [serialize_sponsor(s) for s in rows]})


@bp.get("/gallery")
def public_gallery():
    rows = db.session.execute(
        select(GalleryItem)
        .where(GalleryItem.is_approved.is_(True))
        .order_by(GalleryItem.display_order.asc(), GalleryItem.created_at.desc())
    ).scalars().all()
    return jsonify({"items": [serialize_gallery_item(g) for g in rows]})


@bp.get("/faqs")
def public_faqs():
    rows = db.session.execute(
        select(FAQItem)
        .where(FAQItem.is_published.is_(True))
        .order_by(FAQItem.display_order.asc())
    ).scalars().all()
    return jsonify({"faqs": [serialize_faq(f) for f in rows]})


@bp.get("/announcements")
def public_announcements():
    event_id = (request.args.get("event_id") or "").strip()
    stmt = (
        select(Announcement)
        .where(Announcement.status == "published", Announcement.audience.in_(["all", "event"]))
        .order_by(Announcement.published_at.desc(), Announcement.created_at.desc())
    )
    if event_id:
        stmt = stmt.where(or_(Announcement.event_id == event_id, Announcement.audience == "all"))
    rows = db.session.execute(stmt).scalars().all()
    return jsonify({"announcements": [serialize_announcement(a) for a in rows]})
