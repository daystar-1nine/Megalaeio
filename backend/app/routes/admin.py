from __future__ import annotations

from flask import Blueprint, Response, jsonify, request
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import joinedload

from app.extensions import db
from app.models import (
    Announcement,
    AuditLog,
    CheckIn,
    CoordinatorContact,
    Event,
    EventCategory,
    EventCoordinatorAssignment,
    GalleryItem,
    Payment,
    Registration,
    Result,
    Role,
    ScheduleEntry,
    Sponsor,
    Team,
    Ticket,
    User,
    UserRole,
    Venue,
)
from app.models.base import utc_now
from app.schemas import parse_json_body
from app.schemas.content import (
    AnnouncementWriteSchema,
    GalleryWriteSchema,
    ResultWriteSchema,
    RoleAssignSchema,
    ScheduleEntryWriteSchema,
    SponsorWriteSchema,
)
from app.schemas.event import (
    AssignCoordinatorSchema,
    CategoryCreateSchema,
    EventPatchSchema,
    EventWriteSchema,
    VenueCreateSchema,
)
from app.schemas.registration import AdminRegistrationUpdateSchema
from app.services.audit import record_audit
from app.services.csv_export import build_safe_csv
from app.services.security import (
    error_response,
    get_assigned_event_ids,
    get_current_user,
    require_permission,
)
from app.services.serialization import (
    serialize_announcement,
    serialize_audit_log,
    serialize_category,
    serialize_coordinator_contact,
    serialize_event,
    serialize_gallery_item,
    serialize_payment,
    serialize_registration,
    serialize_result,
    serialize_schedule_entry,
    serialize_sponsor,
    serialize_team,
    serialize_ticket,
    serialize_user,
    serialize_venue,
)
from app.services.uploads import save_approved_upload

bp = Blueprint("admin", __name__, url_prefix="/api/admin")


def _can_access_event(user: User, event_id: str, manage_perm: str, assigned_perm: str) -> bool:
    if user.has_permission(manage_perm):
        return True
    if user.has_permission(assigned_perm) and event_id in get_assigned_event_ids(user):
        return True
    return False


def _detect_schedule_conflicts(
    *,
    day_date,
    start_time,
    end_time,
    venue_id: str | None,
    event_id: str | None,
    exclude_id: str | None = None,
) -> list[dict]:
    if not start_time or not end_time:
        return []
    stmt = select(ScheduleEntry).where(
        ScheduleEntry.day_date == day_date,
        ScheduleEntry.start_time.is_not(None),
        ScheduleEntry.end_time.is_not(None),
    )
    if exclude_id:
        stmt = stmt.where(ScheduleEntry.id != exclude_id)
    existing = db.session.execute(stmt).scalars().all()
    conflicts = []
    for entry in existing:
        overlaps = start_time < entry.end_time and end_time > entry.start_time
        if not overlaps:
            continue
        same_venue = bool(venue_id and entry.venue_id == venue_id)
        same_event = bool(event_id and entry.event_id == event_id)
        if same_venue or same_event:
            conflicts.append(
                {
                    "id": entry.id,
                    "title": entry.title,
                    "reason": "Same venue overlap" if same_venue else "Same event overlap",
                    "start_time": entry.start_time.strftime("%H:%M"),
                    "end_time": entry.end_time.strftime("%H:%M"),
                }
            )
    return conflicts


# --- Dashboard ---
@bp.get("/dashboard")
@require_permission("admin:dashboard", "events:read_assigned", "check_in:read_report")
def dashboard():
    user = get_current_user()
    is_full_admin = user.has_permission("admin:dashboard")

    reg_filter = []
    event_filter = []
    if not is_full_admin:
        assigned = get_assigned_event_ids(user)
        if assigned:
            reg_filter.append(Registration.event_id.in_(assigned))
            event_filter.append(Event.id.in_(assigned))
        elif user.has_permission("check_in:read_report"):
            pass
        else:
            return jsonify(
                {
                    "total_registrations": 0,
                    "confirmed_registrations": 0,
                    "pending_payments_count": 0,
                    "confirmed_payment_minor": 0,
                    "total_check_ins": 0,
                    "events_count": 0,
                    "registrations_by_event": [],
                    "recent_activity": [],
                }
            )

    total_regs = int(
        db.session.execute(
            select(func.count(Registration.id)).where(
                Registration.status != "cancelled", *reg_filter
            )
        ).scalar_one()
    )
    confirmed_regs = int(
        db.session.execute(
            select(func.count(Registration.id)).where(
                Registration.status == "confirmed", *reg_filter
            )
        ).scalar_one()
    )
    total_check_ins = int(
        db.session.execute(select(func.count(CheckIn.id))).scalar_one()
    )
    events_count = int(
        db.session.execute(select(func.count(Event.id)).where(*event_filter)).scalar_one()
    )

    pending_payments = 0
    confirmed_payment_minor = 0
    if is_full_admin:
        pending_payments = int(
            db.session.execute(
                select(func.count(Payment.id)).where(Payment.status == "pending")
            ).scalar_one()
        )
        confirmed_payment_minor = int(
            db.session.execute(
                select(func.coalesce(func.sum(Payment.amount_minor), 0)).where(
                    Payment.status == "succeeded"
                )
            ).scalar_one()
        )

    by_event_stmt = (
        select(Event.id, Event.name, Event.slug, Event.registration_status, func.count(Registration.id))
        .outerjoin(
            Registration,
            (Registration.event_id == Event.id) & (Registration.status != "cancelled"),
        )
        .where(*event_filter)
        .group_by(Event.id, Event.name, Event.slug, Event.registration_status)
        .order_by(Event.name.asc())
    )
    by_event = [
        {
            "event_id": eid,
            "name": name,
            "slug": slug,
            "registration_status": rstatus,
            "count": int(cnt),
        }
        for eid, name, slug, rstatus, cnt in db.session.execute(by_event_stmt).all()
    ]

    recent_audit = []
    if user.has_permission("audit:read"):
        logs = db.session.execute(
            select(AuditLog).order_by(AuditLog.created_at.desc()).limit(10)
        ).scalars().all()
        recent_audit = [serialize_audit_log(entry) for entry in logs]

    return jsonify(
        {
            "total_registrations": total_regs,
            "confirmed_registrations": confirmed_regs,
            "pending_payments_count": pending_payments,
            "confirmed_payment_minor": confirmed_payment_minor,
            "total_check_ins": total_check_ins,
            "events_count": events_count,
            "registrations_by_event": by_event,
            "recent_activity": recent_audit,
        }
    )


# --- Events, Categories, Venues, Uploads ---
@bp.get("/events")
@require_permission("events:manage", "events:read_assigned")
def admin_list_events():
    user = get_current_user()
    stmt = (
        select(Event)
        .options(joinedload(Event.category), joinedload(Event.venue))
        .order_by(Event.display_order.asc(), Event.name.asc())
    )
    if not user.has_permission("events:manage"):
        assigned = get_assigned_event_ids(user)
        if not assigned:
            return jsonify({"events": [], "categories": [], "venues": []})
        stmt = stmt.where(Event.id.in_(assigned))

    events = db.session.execute(stmt).unique().scalars().all()
    counts = dict(
        db.session.execute(
            select(Registration.event_id, func.count(Registration.id))
            .where(Registration.status.in_(["pending", "awaiting_payment", "confirmed"]))
            .group_by(Registration.event_id)
        ).all()
    )
    categories = db.session.execute(
        select(EventCategory).order_by(EventCategory.display_order.asc())
    ).scalars().all()
    venues = db.session.execute(select(Venue).order_by(Venue.name.asc())).scalars().all()
    return jsonify(
        {
            "events": [
                serialize_event(ev, include_details=True, active_count=int(counts.get(ev.id, 0)))
                for ev in events
            ],
            "categories": [serialize_category(c) for c in categories],
            "venues": [serialize_venue(v) for v in venues],
        }
    )


@bp.post("/events")
@require_permission("events:manage")
def create_event():
    user = get_current_user()
    parsed, errors = parse_json_body(EventWriteSchema)
    if errors:
        return error_response("validation_error", "Please review the event fields.", 400, errors)

    ev = Event(**parsed.model_dump())
    db.session.add(ev)
    try:
        db.session.flush()
    except IntegrityError:
        db.session.rollback()
        return error_response("duplicate_slug", "An event with this slug already exists.", 409)

    record_audit("event.created", "event", ev.id, actor=user, meta={"slug": ev.slug})
    db.session.commit()
    return jsonify({"event": serialize_event(ev, include_details=True)}), 201


@bp.patch("/events/<event_id>")
@require_permission("events:manage", "events:edit_assigned")
def update_event(event_id: str):
    user = get_current_user()
    if not _can_access_event(user, event_id, "events:manage", "events:edit_assigned"):
        return error_response("forbidden", "You cannot modify this event.", 403)

    ev = db.session.get(Event, event_id)
    if ev is None:
        return error_response("not_found", "Event not found.", 404)

    parsed, errors = parse_json_body(EventPatchSchema)
    if errors:
        return error_response("validation_error", "Please review the updated fields.", 400, errors)

    updates = parsed.model_dump(exclude_unset=True)
    # Prevent coordinators from publishing or modifying fees/payment requirements unilaterally.
    if not user.has_permission("events:manage"):
        restricted = {"is_published", "registration_fee_minor", "requires_payment", "registration_status"}
        attempted = restricted.intersection(updates.keys())
        if attempted:
            return error_response(
                "forbidden",
                "Only administrators may publish events or change fees/registration status.",
                403,
            )

    min_ts = updates.get("min_team_size", ev.min_team_size)
    max_ts = updates.get("max_team_size", ev.max_team_size)
    if min_ts is not None and max_ts is not None and max_ts < min_ts:
        return error_response(
            "validation_error",
            "Maximum team size must be greater than or equal to minimum team size.",
            400,
        )

    for key, val in updates.items():
        setattr(ev, key, val)

    record_audit("event.updated", "event", ev.id, actor=user, meta={"fields": sorted(updates.keys())})
    db.session.commit()
    return jsonify({"event": serialize_event(ev, include_details=True)})


@bp.post("/events/<event_id>/coordinators")
@require_permission("events:manage")
def assign_coordinator(event_id: str):
    user = get_current_user()
    ev = db.session.get(Event, event_id)
    if ev is None:
        return error_response("not_found", "Event not found.", 404)
    parsed, errors = parse_json_body(AssignCoordinatorSchema)
    if errors:
        return error_response("validation_error", "Invalid coordinator assignment.", 400, errors)

    target_user = db.session.get(User, parsed.user_id)
    if target_user is None:
        return error_response("not_found", "User not found.", 404)

    existing = db.session.execute(
        select(EventCoordinatorAssignment).where(
            EventCoordinatorAssignment.event_id == event_id,
            EventCoordinatorAssignment.user_id == parsed.user_id,
        )
    ).scalar_one_or_none()
    if existing is None:
        db.session.add(EventCoordinatorAssignment(event_id=event_id, user_id=parsed.user_id))
        record_audit(
            "event.coordinator_assigned",
            "event",
            event_id,
            actor=user,
            meta={"assigned_user_email": target_user.email},
        )
        db.session.commit()
    return jsonify({"status": "assigned"}), 200


@bp.post("/categories")
@require_permission("events:manage")
def create_category():
    user = get_current_user()
    parsed, errors = parse_json_body(CategoryCreateSchema)
    if errors:
        return error_response("validation_error", "Invalid category data.", 400, errors)
    cat = EventCategory(**parsed.model_dump())
    db.session.add(cat)
    try:
        db.session.flush()
    except IntegrityError:
        db.session.rollback()
        return error_response("duplicate_category", "Category name or slug already exists.", 409)
    record_audit("category.created", "event_category", cat.id, actor=user, meta={"slug": cat.slug})
    db.session.commit()
    return jsonify({"category": serialize_category(cat)}), 201


@bp.post("/venues")
@require_permission("events:manage")
def create_venue():
    user = get_current_user()
    parsed, errors = parse_json_body(VenueCreateSchema)
    if errors:
        return error_response("validation_error", "Invalid venue data.", 400, errors)
    venue = Venue(**parsed.model_dump())
    db.session.add(venue)
    try:
        db.session.flush()
    except IntegrityError:
        db.session.rollback()
        return error_response("duplicate_venue", "A venue with this name already exists.", 409)
    record_audit("venue.created", "venue", venue.id, actor=user, meta={"name": venue.name})
    db.session.commit()
    return jsonify({"venue": serialize_venue(venue)}), 201


@bp.post("/uploads")
@require_permission("events:manage", "content:manage")
def upload_file():
    user = get_current_user()
    kind = (request.form.get("kind") or "media").strip().lower()
    if kind not in {"media", "rulebook"}:
        return error_response("invalid_kind", "Upload kind must be 'media' or 'rulebook'.", 400)
    file = request.files.get("file")
    url, err = save_approved_upload(file, kind)
    if err:
        return error_response("upload_rejected", err, 400)
    record_audit("asset.uploaded", "upload", None, actor=user, meta={"kind": kind, "url": url})
    db.session.commit()
    return jsonify({"url": url}), 201


# --- Registrations & Safe CSV Export ---
@bp.get("/registrations")
@require_permission("registrations:manage", "registrations:read_assigned")
def admin_list_registrations():
    user = get_current_user()
    q = (request.args.get("q") or "").strip()
    event_id = (request.args.get("event_id") or "").strip()
    status_filter = (request.args.get("status") or "").strip().lower()
    sort_by = (request.args.get("sort") or "submitted_desc").strip().lower()
    page = max(1, int(request.args.get("page", 1) or 1))
    page_size = min(100, max(1, int(request.args.get("page_size", 25) or 25)))

    stmt = select(Registration).options(
        joinedload(Registration.event),
        joinedload(Registration.team).joinedload(Team.members),
        joinedload(Registration.payments),
        joinedload(Registration.ticket),
    )

    if not user.has_permission("registrations:manage"):
        assigned = get_assigned_event_ids(user)
        if not assigned:
            return jsonify({"registrations": [], "total": 0, "page": page, "page_size": page_size})
        stmt = stmt.where(Registration.event_id.in_(assigned))

    if event_id:
        stmt = stmt.where(Registration.event_id == event_id)
    if status_filter in {"pending", "awaiting_payment", "confirmed", "cancelled", "rejected"}:
        stmt = stmt.where(Registration.status == status_filter)
    if q:
        pat = f"%{q}%"
        stmt = stmt.where(
            or_(
                Registration.reference_code.ilike(pat),
                Registration.participant_name.ilike(pat),
                Registration.participant_email.ilike(pat),
                Registration.college.ilike(pat),
            )
        )

    total = int(db.session.execute(select(func.count()).select_from(stmt.subquery())).scalar_one())

    if sort_by == "submitted_asc":
        stmt = stmt.order_by(Registration.submitted_at.asc())
    elif sort_by == "name_asc":
        stmt = stmt.order_by(Registration.participant_name.asc())
    else:
        stmt = stmt.order_by(Registration.submitted_at.desc())

    rows = (
        db.session.execute(stmt.offset((page - 1) * page_size).limit(page_size))
        .unique()
        .scalars()
        .all()
    )
    return jsonify(
        {
            "registrations": [
                serialize_registration(
                    r, include_event=True, include_team=True, include_payments=True, include_ticket=True
                )
                for r in rows
            ],
            "total": total,
            "page": page,
            "page_size": page_size,
        }
    )


@bp.patch("/registrations/<reg_id>")
@require_permission("registrations:manage")
def admin_update_registration(reg_id: str):
    user = get_current_user()
    reg = db.session.get(Registration, reg_id)
    if reg is None:
        return error_response("not_found", "Registration not found.", 404)
    parsed, errors = parse_json_body(AdminRegistrationUpdateSchema)
    if errors:
        return error_response("validation_error", "Invalid registration update.", 400, errors)
    updates = parsed.model_dump(exclude_unset=True)
    for k, v in updates.items():
        setattr(reg, k, v)
    record_audit(
        "registration.updated",
        "registration",
        reg.id,
        actor=user,
        meta={"reference_code": reg.reference_code, "updates": updates},
    )
    db.session.commit()
    return jsonify({"registration": serialize_registration(reg, include_event=True, include_team=True)})


@bp.get("/registrations/export")
@require_permission("registrations:export")
def export_registrations_csv():
    user = get_current_user()
    event_id = (request.args.get("event_id") or "").strip()
    stmt = (
        select(Registration)
        .options(joinedload(Registration.event), joinedload(Registration.team))
        .order_by(Registration.submitted_at.desc())
    )
    if event_id:
        stmt = stmt.where(Registration.event_id == event_id)
    rows = db.session.execute(stmt).unique().scalars().all()

    headers = [
        "Reference Code",
        "Event",
        "Status",
        "Participant Name",
        "Email",
        "Phone",
        "College",
        "Academic Year",
        "Branch",
        "Team Name",
        "Submitted At (UTC)",
    ]
    data_rows = [
        [
            r.reference_code,
            r.event.name if r.event else "",
            r.status,
            r.participant_name,
            r.participant_email,
            r.participant_phone,
            r.college,
            r.academic_year,
            r.branch,
            r.team.name if r.team else "",
            r.submitted_at.isoformat() if r.submitted_at else "",
        ]
        for r in rows
    ]
    csv_text = build_safe_csv(headers, data_rows)
    record_audit(
        "registration.csv_exported",
        "registration",
        event_id or "all",
        actor=user,
        meta={"row_count": len(data_rows)},
    )
    db.session.commit()
    return Response(
        csv_text,
        mimetype="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="megaleio-2027-registrations.csv"',
            "Cache-Control": "no-store",
        },
    )


# --- Teams ---
@bp.get("/teams")
@require_permission("teams:manage", "teams:read_assigned")
def admin_list_teams():
    user = get_current_user()
    stmt = select(Team).options(joinedload(Team.members), joinedload(Team.event)).order_by(Team.created_at.desc())
    if not user.has_permission("teams:manage"):
        assigned = get_assigned_event_ids(user)
        if not assigned:
            return jsonify({"teams": []})
        stmt = stmt.where(Team.event_id.in_(assigned))
    rows = db.session.execute(stmt).unique().scalars().all()
    return jsonify(
        {
            "teams": [
                {**serialize_team(t), "event_name": t.event.name if t.event else None}
                for t in rows
            ]
        }
    )


# --- Payments ---
@bp.get("/payments")
@require_permission("payments:manage")
def admin_list_payments():
    rows = db.session.execute(
        select(Payment).options(joinedload(Payment.registration)).order_by(Payment.created_at.desc()).limit(200)
    ).unique().scalars().all()
    return jsonify(
        {
            "payments": [
                {
                    **serialize_payment(p),
                    "reference_code": p.registration.reference_code if p.registration else None,
                    "participant_name": p.registration.participant_name if p.registration else None,
                }
                for p in rows
            ]
        }
    )


# --- Tickets ---
@bp.get("/tickets")
@require_permission("tickets:manage")
def admin_list_tickets():
    rows = db.session.execute(
        select(Ticket)
        .options(joinedload(Ticket.registration), joinedload(Ticket.event), joinedload(Ticket.check_in))
        .order_by(Ticket.issued_at.desc())
        .limit(200)
    ).unique().scalars().all()
    return jsonify(
        {
            "tickets": [
                {
                    **serialize_ticket(t),
                    "reference_code": t.registration.reference_code if t.registration else None,
                    "participant_name": t.registration.participant_name if t.registration else None,
                    "event_name": t.event.name if t.event else None,
                }
                for t in rows
            ]
        }
    )


# --- Schedules with Conflict Warnings ---
@bp.get("/schedules")
@require_permission("schedules:manage", "schedules:read")
def admin_list_schedules():
    rows = db.session.execute(
        select(ScheduleEntry)
        .options(joinedload(ScheduleEntry.event), joinedload(ScheduleEntry.venue))
        .order_by(ScheduleEntry.day_date.asc(), ScheduleEntry.start_time.asc())
    ).unique().scalars().all()
    return jsonify({"entries": [serialize_schedule_entry(r) for r in rows]})


@bp.post("/schedules")
@require_permission("schedules:manage")
def create_schedule():
    user = get_current_user()
    parsed, errors = parse_json_body(ScheduleEntryWriteSchema)
    if errors:
        return error_response("validation_error", "Invalid schedule entry.", 400, errors)

    conflicts = _detect_schedule_conflicts(
        day_date=parsed.day_date,
        start_time=parsed.start_time,
        end_time=parsed.end_time,
        venue_id=parsed.venue_id,
        event_id=parsed.event_id,
    )
    entry = ScheduleEntry(**parsed.model_dump())
    db.session.add(entry)
    db.session.flush()
    record_audit(
        "schedule.created",
        "schedule_entry",
        entry.id,
        actor=user,
        meta={"title": entry.title, "conflicts": len(conflicts)},
    )
    db.session.commit()
    return jsonify({"entry": serialize_schedule_entry(entry), "conflicts": conflicts}), 201


@bp.patch("/schedules/<entry_id>")
@require_permission("schedules:manage")
def update_schedule(entry_id: str):
    user = get_current_user()
    entry = db.session.get(ScheduleEntry, entry_id)
    if entry is None:
        return error_response("not_found", "Schedule entry not found.", 404)
    parsed, errors = parse_json_body(ScheduleEntryWriteSchema)
    if errors:
        return error_response("validation_error", "Invalid schedule entry.", 400, errors)

    conflicts = _detect_schedule_conflicts(
        day_date=parsed.day_date,
        start_time=parsed.start_time,
        end_time=parsed.end_time,
        venue_id=parsed.venue_id,
        event_id=parsed.event_id,
        exclude_id=entry.id,
    )
    for k, v in parsed.model_dump().items():
        setattr(entry, k, v)
    record_audit("schedule.updated", "schedule_entry", entry.id, actor=user, meta={"title": entry.title})
    db.session.commit()
    return jsonify({"entry": serialize_schedule_entry(entry), "conflicts": conflicts})


@bp.delete("/schedules/<entry_id>")
@require_permission("schedules:manage")
def delete_schedule(entry_id: str):
    user = get_current_user()
    entry = db.session.get(ScheduleEntry, entry_id)
    if entry is None:
        return error_response("not_found", "Schedule entry not found.", 404)
    db.session.delete(entry)
    record_audit("schedule.deleted", "schedule_entry", entry_id, actor=user)
    db.session.commit()
    return jsonify({"status": "deleted"})


# --- Announcements ---
@bp.get("/announcements")
@require_permission("announcements:manage", "announcements:read")
def admin_list_announcements():
    rows = db.session.execute(
        select(Announcement).order_by(Announcement.created_at.desc())
    ).scalars().all()
    return jsonify({"announcements": [serialize_announcement(a) for a in rows]})


@bp.post("/announcements")
@require_permission("announcements:manage")
def create_announcement():
    user = get_current_user()
    parsed, errors = parse_json_body(AnnouncementWriteSchema)
    if errors:
        return error_response("validation_error", "Invalid announcement fields.", 400, errors)
    ann = Announcement(
        **parsed.model_dump(),
        author_id=user.id,
        published_at=utc_now() if parsed.status == "published" else None,
    )
    db.session.add(ann)
    db.session.flush()
    record_audit("announcement.created", "announcement", ann.id, actor=user, meta={"status": ann.status})
    db.session.commit()
    return jsonify({"announcement": serialize_announcement(ann)}), 201


@bp.patch("/announcements/<ann_id>")
@require_permission("announcements:manage")
def update_announcement(ann_id: str):
    user = get_current_user()
    ann = db.session.get(Announcement, ann_id)
    if ann is None:
        return error_response("not_found", "Announcement not found.", 404)
    parsed, errors = parse_json_body(AnnouncementWriteSchema)
    if errors:
        return error_response("validation_error", "Invalid announcement fields.", 400, errors)
    was_published = ann.status == "published"
    for k, v in parsed.model_dump().items():
        setattr(ann, k, v)
    if parsed.status == "published" and not was_published:
        ann.published_at = utc_now()
    record_audit("announcement.updated", "announcement", ann.id, actor=user, meta={"status": ann.status})
    db.session.commit()
    return jsonify({"announcement": serialize_announcement(ann)})


# --- Sponsors, Gallery, Contacts ---
@bp.get("/sponsors")
@require_permission("content:manage")
def admin_sponsors():
    rows = db.session.execute(select(Sponsor).order_by(Sponsor.display_order.asc())).scalars().all()
    return jsonify({"sponsors": [serialize_sponsor(s) for s in rows]})


@bp.post("/sponsors")
@require_permission("content:manage")
def admin_create_sponsor():
    user = get_current_user()
    parsed, errors = parse_json_body(SponsorWriteSchema)
    if errors:
        return error_response("validation_error", "Invalid sponsor data.", 400, errors)
    sp = Sponsor(**parsed.model_dump())
    db.session.add(sp)
    db.session.flush()
    record_audit("sponsor.created", "sponsor", sp.id, actor=user, meta={"name": sp.name})
    db.session.commit()
    return jsonify({"sponsor": serialize_sponsor(sp)}), 201


@bp.get("/gallery")
@require_permission("content:manage")
def admin_gallery():
    rows = db.session.execute(select(GalleryItem).order_by(GalleryItem.display_order.asc())).scalars().all()
    return jsonify({"items": [serialize_gallery_item(g) for g in rows]})


@bp.post("/gallery")
@require_permission("content:manage")
def admin_create_gallery():
    user = get_current_user()
    parsed, errors = parse_json_body(GalleryWriteSchema)
    if errors:
        return error_response("validation_error", "Invalid gallery item data.", 400, errors)
    item = GalleryItem(**parsed.model_dump())
    db.session.add(item)
    db.session.flush()
    record_audit("gallery.created", "gallery_item", item.id, actor=user, meta={"title": item.title})
    db.session.commit()
    return jsonify({"item": serialize_gallery_item(item)}), 201


@bp.get("/contacts")
@require_permission("content:manage")
def admin_contacts():
    rows = db.session.execute(
        select(CoordinatorContact).order_by(CoordinatorContact.role_type.desc(), CoordinatorContact.display_order.asc())
    ).scalars().all()
    return jsonify({"contacts": [serialize_coordinator_contact(c) for c in rows]})


# --- Results ---
@bp.get("/results")
@require_permission("results:manage", "results:edit_assigned")
def admin_list_results():
    user = get_current_user()
    stmt = select(Result).options(joinedload(Result.event)).order_by(Result.rank.asc().nulls_last())
    if not user.has_permission("results:manage"):
        assigned = get_assigned_event_ids(user)
        if not assigned:
            return jsonify({"results": []})
        stmt = stmt.where(Result.event_id.in_(assigned))
    rows = db.session.execute(stmt).unique().scalars().all()
    return jsonify({"results": [serialize_result(r) for r in rows]})


@bp.post("/results")
@require_permission("results:manage", "results:edit_assigned")
def admin_create_result():
    user = get_current_user()
    parsed, errors = parse_json_body(ResultWriteSchema)
    if errors:
        return error_response("validation_error", "Invalid result fields.", 400, errors)
    if not _can_access_event(user, parsed.event_id, "results:manage", "results:edit_assigned"):
        return error_response("forbidden", "You cannot manage results for this event.", 403)
    if parsed.is_published and not user.has_permission("results:manage"):
        return error_response("forbidden", "Only administrators may publish official results.", 403)
    res = Result(**parsed.model_dump(), published_at=utc_now() if parsed.is_published else None)
    db.session.add(res)
    db.session.flush()
    record_audit("result.created", "result", res.id, actor=user, meta={"event_id": res.event_id})
    db.session.commit()
    return jsonify({"result": serialize_result(res)}), 201


# --- Audit Logs & User Roles ---
@bp.get("/audit-logs")
@require_permission("audit:read")
def admin_audit_logs():
    action_filter = (request.args.get("action") or "").strip()
    limit = min(200, max(1, int(request.args.get("limit", 100) or 100)))
    stmt = select(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit)
    if action_filter:
        stmt = stmt.where(AuditLog.action.ilike(f"%{action_filter}%"))
    rows = db.session.execute(stmt).scalars().all()
    return jsonify({"logs": [serialize_audit_log(entry) for entry in rows]})


@bp.get("/users")
@require_permission("users:manage")
def admin_list_users():
    rows = db.session.execute(
        select(User)
        .options(joinedload(User.role_links).joinedload(UserRole.role))
        .order_by(User.created_at.desc())
        .limit(200)
    ).unique().scalars().all()
    return jsonify({"users": [serialize_user(u) for u in rows]})


@bp.put("/users/<user_id>/roles")
@require_permission("users:manage")
def admin_update_user_roles(user_id: str):
    actor = get_current_user()
    target = db.session.get(User, user_id)
    if target is None:
        return error_response("not_found", "User not found.", 404)
    parsed, errors = parse_json_body(RoleAssignSchema)
    if errors:
        return error_response("validation_error", "Invalid role list.", 400, errors)

    role_objs = db.session.execute(
        select(Role).where(Role.name.in_(parsed.roles))
    ).scalars().all()
    found_names = {r.name for r in role_objs}
    if found_names != set(parsed.roles):
        return error_response("invalid_role", "One or more requested roles do not exist.", 400)

    db.session.execute(UserRole.__table__.delete().where(UserRole.user_id == target.id))
    for role in role_objs:
        db.session.add(UserRole(user_id=target.id, role_id=role.id))
    record_audit(
        "user.roles_updated",
        "user",
        target.id,
        actor=actor,
        meta={"roles": sorted(found_names), "target_email": target.email},
    )
    db.session.commit()
    return jsonify({"user": serialize_user(target, include_permissions=True)})
