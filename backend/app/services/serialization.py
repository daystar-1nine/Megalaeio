from __future__ import annotations

from decimal import Decimal

from app.models import (
    Announcement,
    AuditLog,
    CheckIn,
    CoordinatorContact,
    Event,
    EventCategory,
    FAQItem,
    GalleryItem,
    Payment,
    Registration,
    Result,
    ScheduleEntry,
    Sponsor,
    Team,
    TeamMember,
    Ticket,
    User,
    Venue,
)


def _iso(dt) -> str | None:
    return dt.isoformat() if dt is not None else None


def serialize_user(user: User, include_permissions: bool = False) -> dict:
    data = {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "college": user.college,
        "academic_year": user.academic_year,
        "branch": user.branch,
        "phone": user.phone,
        "is_active": user.is_active,
        "roles": sorted(user.role_names),
        "created_at": _iso(user.created_at),
    }
    if include_permissions:
        data["permissions"] = sorted(user.permissions)
    return data


def serialize_category(cat: EventCategory) -> dict:
    return {
        "id": cat.id,
        "name": cat.name,
        "slug": cat.slug,
        "description": cat.description,
        "is_poster_group": cat.is_poster_group,
        "display_order": cat.display_order,
        "is_active": cat.is_active,
    }


def serialize_venue(venue: Venue) -> dict:
    return {
        "id": venue.id,
        "name": venue.name,
        "building": venue.building,
        "room": venue.room,
        "directions": venue.directions,
        "is_confirmed": venue.is_confirmed,
    }


def serialize_coordinator_contact(c: CoordinatorContact) -> dict:
    return {
        "id": c.id,
        "full_name": c.full_name,
        "phone": c.phone,
        "role_type": c.role_type,
        "department": c.department,
        "is_confirmed": c.is_confirmed,
        "source_note": c.source_note,
        "display_order": c.display_order,
        "is_public": c.is_public,
    }


def serialize_schedule_entry(entry: ScheduleEntry) -> dict:
    return {
        "id": entry.id,
        "event_id": entry.event_id,
        "event_name": entry.event.name if entry.event else None,
        "event_slug": entry.event.slug if entry.event else None,
        "title": entry.title,
        "day_date": entry.day_date.isoformat() if entry.day_date else None,
        "start_time": entry.start_time.strftime("%H:%M") if entry.start_time else None,
        "end_time": entry.end_time.strftime("%H:%M") if entry.end_time else None,
        "description": entry.description,
        "venue": serialize_venue(entry.venue) if entry.venue else None,
        "is_published": entry.is_published,
    }


def serialize_event(event: Event, include_details: bool = False, active_count: int | None = None) -> dict:
    data: dict = {
        "id": event.id,
        "name": event.name,
        "slug": event.slug,
        "poster_group": event.poster_group,
        "category": serialize_category(event.category) if event.category else None,
        "short_summary": event.short_summary,
        "participation_mode": event.participation_mode,
        "min_team_size": event.min_team_size,
        "max_team_size": event.max_team_size,
        "registration_fee_minor": event.registration_fee_minor,
        "currency": event.currency,
        "requires_payment": event.requires_payment,
        "prize_details": event.prize_details,
        "capacity": event.capacity,
        "registration_opens_at": _iso(event.registration_opens_at),
        "registration_closes_at": _iso(event.registration_closes_at),
        "registration_status": event.registration_status,
        "is_published": event.is_published,
        "banner_url": event.banner_url,
        "rulebook_url": event.rulebook_url,
        "visual_key": event.visual_key,
        "accent_color": event.accent_color,
        "display_order": event.display_order,
        "venue": serialize_venue(event.venue) if event.venue else None,
        "updated_at": _iso(event.updated_at),
    }
    if active_count is not None:
        data["active_registrations"] = active_count
        if event.capacity is not None:
            data["spots_remaining"] = max(0, event.capacity - active_count)
    if include_details:
        data.update(
            {
                "description": event.description,
                "rules": event.rules,
                "eligibility": event.eligibility,
                "coordinators": [
                    serialize_coordinator_contact(link.contact)
                    for link in event.public_coordinators
                    if link.contact and link.contact.is_public
                ],
                "schedule_entries": [
                    serialize_schedule_entry(se)
                    for se in event.schedule_entries
                    if se.is_published
                ],
            }
        )
    return data


def serialize_team_member(m: TeamMember) -> dict:
    return {
        "id": m.id,
        "full_name": m.full_name,
        "email": m.email,
        "phone": m.phone,
        "college": m.college,
        "academic_year": m.academic_year,
        "branch": m.branch,
        "is_captain": m.is_captain,
    }


def serialize_team(team: Team) -> dict:
    return {
        "id": team.id,
        "name": team.name,
        "event_id": team.event_id,
        "owner_user_id": team.owner_user_id,
        "members": [serialize_team_member(m) for m in team.members],
        "created_at": _iso(team.created_at),
    }


def serialize_payment(p: Payment) -> dict:
    return {
        "id": p.id,
        "registration_id": p.registration_id,
        "provider": p.provider,
        "provider_order_id": p.provider_order_id,
        "provider_payment_id": p.provider_payment_id,
        "amount_minor": p.amount_minor,
        "currency": p.currency,
        "status": p.status,
        "is_sandbox": p.is_sandbox,
        "failure_reason": p.failure_reason,
        "verified_at": _iso(p.verified_at),
        "created_at": _iso(p.created_at),
    }


def serialize_ticket(t: Ticket, raw_token: str | None = None) -> dict:
    data = {
        "id": t.id,
        "registration_id": t.registration_id,
        "event_id": t.event_id,
        "token_hint": t.token_hint,
        "status": t.status,
        "issued_at": _iso(t.issued_at),
        "revoked_at": _iso(t.revoked_at),
        "checked_in": t.check_in is not None,
        "checked_in_at": _iso(t.check_in.checked_in_at) if t.check_in else None,
    }
    if raw_token is not None:
        data["token"] = raw_token
    return data


def serialize_check_in(ci: CheckIn) -> dict:
    return {
        "id": ci.id,
        "ticket_id": ci.ticket_id,
        "registration_id": ci.registration_id,
        "event_id": ci.event_id,
        "checked_in_by_user_id": ci.checked_in_by_user_id,
        "method": ci.method,
        "notes": ci.notes,
        "checked_in_at": _iso(ci.checked_in_at),
    }


def serialize_registration(
    reg: Registration,
    *,
    include_event: bool = True,
    include_team: bool = False,
    include_payments: bool = False,
    include_ticket: bool = False,
) -> dict:
    data: dict = {
        "id": reg.id,
        "reference_code": reg.reference_code,
        "event_id": reg.event_id,
        "user_id": reg.user_id,
        "team_id": reg.team_id,
        "status": reg.status,
        "participant_name": reg.participant_name,
        "participant_email": reg.participant_email,
        "participant_phone": reg.participant_phone,
        "college": reg.college,
        "academic_year": reg.academic_year,
        "branch": reg.branch,
        "payment_required_snapshot": reg.payment_required_snapshot,
        "fee_amount_minor_snapshot": reg.fee_amount_minor_snapshot,
        "currency_snapshot": reg.currency_snapshot,
        "notes": reg.notes,
        "submitted_at": _iso(reg.submitted_at),
        "updated_at": _iso(reg.updated_at),
    }
    if include_event and reg.event:
        data["event"] = {
            "id": reg.event.id,
            "name": reg.event.name,
            "slug": reg.event.slug,
            "accent_color": reg.event.accent_color,
            "participation_mode": reg.event.participation_mode,
        }
    if include_team:
        data["team"] = serialize_team(reg.team) if reg.team else None
    if include_payments:
        data["payments"] = [serialize_payment(p) for p in reg.payments]
    if include_ticket:
        data["ticket"] = serialize_ticket(reg.ticket) if reg.ticket else None
    return data


def serialize_announcement(a: Announcement) -> dict:
    return {
        "id": a.id,
        "title": a.title,
        "content": a.content,
        "audience": a.audience,
        "event_id": a.event_id,
        "status": a.status,
        "published_at": _iso(a.published_at),
        "created_at": _iso(a.created_at),
        "updated_at": _iso(a.updated_at),
    }


def serialize_sponsor(s: Sponsor) -> dict:
    return {
        "id": s.id,
        "name": s.name,
        "tier": s.tier,
        "logo_url": s.logo_url,
        "website_url": s.website_url,
        "is_approved": s.is_approved,
        "display_order": s.display_order,
    }


def serialize_gallery_item(g: GalleryItem) -> dict:
    return {
        "id": g.id,
        "title": g.title,
        "caption": g.caption,
        "image_url": g.image_url,
        "alt_text": g.alt_text,
        "event_id": g.event_id,
        "is_approved": g.is_approved,
        "display_order": g.display_order,
    }


def serialize_faq(f: FAQItem) -> dict:
    return {
        "id": f.id,
        "question": f.question,
        "answer": f.answer,
        "display_order": f.display_order,
        "is_published": f.is_published,
    }


def serialize_result(r: Result) -> dict:
    score_val = float(r.score) if isinstance(r.score, Decimal) else r.score
    return {
        "id": r.id,
        "event_id": r.event_id,
        "event_name": r.event.name if r.event else None,
        "event_slug": r.event.slug if r.event else None,
        "participant_or_team_name": r.participant_or_team_name,
        "rank": r.rank,
        "score": score_val,
        "remarks": r.remarks,
        "is_published": r.is_published,
        "published_at": _iso(r.published_at),
    }


def serialize_audit_log(log: AuditLog) -> dict:
    return {
        "id": log.id,
        "actor_user_id": log.actor_user_id,
        "actor_email": log.actor_email,
        "action": log.action,
        "target_type": log.target_type,
        "target_id": log.target_id,
        "meta": log.meta,
        "ip_address": log.ip_address,
        "created_at": _iso(log.created_at),
    }
