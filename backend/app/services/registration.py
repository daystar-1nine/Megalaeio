from __future__ import annotations

import hashlib
import json
import secrets

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import Event, IdempotencyKey, Registration, Team, TeamMember, User
from app.models.base import utc_now
from app.services.audit import record_audit
from app.services.email import send_registration_confirmation
from app.services.serialization import serialize_registration

REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


class RegistrationError(Exception):
    def __init__(self, code: str, message: str, status: int = 400, details: dict | None = None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.details = details


def _generate_reference_code() -> str:
    for _ in range(10):
        suffix = "".join(secrets.choice(REF_ALPHABET) for _ in range(8))
        code = f"MGL27-{suffix}"
        exists = db.session.execute(
            select(Registration.id).where(Registration.reference_code == code)
        ).scalar_one_or_none()
        if exists is None:
            return code
    return f"MGL27-{secrets.token_hex(5).upper()}"


def _fingerprint(payload: dict) -> str:
    canonical = json.dumps(payload, sort_keys=True, default=str).encode("utf-8")
    return hashlib.sha256(canonical).hexdigest()


def active_registration_count(event_id: str) -> int:
    return int(
        db.session.execute(
            select(func.count(Registration.id)).where(
                Registration.event_id == event_id,
                Registration.status.in_(["pending", "awaiting_payment", "confirmed"]),
            )
        ).scalar_one()
    )


def submit_registration(
    *,
    user: User,
    payload: dict,
    idempotency_key: str | None = None,
) -> tuple[dict, int, bool]:
    req_fp = _fingerprint(payload)
    if idempotency_key:
        idem_clean = idempotency_key.strip()[:120]
        existing_idem = db.session.execute(
            select(IdempotencyKey).where(
                IdempotencyKey.user_id == user.id,
                IdempotencyKey.scope == "create_registration",
                IdempotencyKey.key == idem_clean,
            )
        ).scalar_one_or_none()
        if existing_idem:
            if existing_idem.request_fingerprint != req_fp:
                raise RegistrationError(
                    "idempotency_conflict",
                    "This idempotency key was already used with different registration details.",
                    409,
                )
            return existing_idem.response_body, existing_idem.response_status, True
    else:
        idem_clean = None

    event_id = payload["event_id"]
    event_stmt = select(Event).where(Event.id == event_id)
    if db.engine.dialect.name == "postgresql":
        event_stmt = event_stmt.with_for_update()
    event = db.session.execute(event_stmt).scalar_one_or_none()
    if event is None or not event.is_published:
        raise RegistrationError("event_not_found", "The selected event is not available.", 404)

    now = utc_now()
    if event.registration_status != "open":
        messages = {
            "tba": "Registration for this event has not opened yet. Details are to be announced.",
            "closed": "Registration for this event is closed.",
            "full": "Registration capacity for this event has been reached.",
        }
        raise RegistrationError(
            "registration_unavailable",
            messages.get(event.registration_status, "Registration is unavailable for this event."),
            409,
        )

    if event.registration_opens_at and now < event.registration_opens_at:
        raise RegistrationError(
            "registration_not_open",
            "Registration has not opened yet for this event.",
            409,
        )
    if event.registration_closes_at and now > event.registration_closes_at:
        raise RegistrationError(
            "registration_closed",
            "Registration deadline has passed for this event.",
            409,
        )

    if event.capacity is not None:
        current_count = active_registration_count(event.id)
        if current_count >= event.capacity:
            raise RegistrationError(
                "event_full",
                "This event has reached its configured registration capacity.",
                409,
            )

    # Check duplicate active registration by authenticated user
    dup_user = db.session.execute(
        select(Registration).where(
            Registration.event_id == event.id,
            Registration.user_id == user.id,
            Registration.status != "cancelled",
        )
    ).scalar_one_or_none()
    if dup_user:
        raise RegistrationError(
            "duplicate_registration",
            "You already have an active registration for this event.",
            409,
            details={"reference_code": dup_user.reference_code},
        )

    # Team validation grounded strictly in event configuration
    team_name = (payload.get("team_name") or "").strip() or None
    raw_members = payload.get("team_members") or []
    mode = event.participation_mode

    if mode == "team" and not team_name:
        raise RegistrationError("team_required", "A team name is required for this event.", 400)
    if mode == "individual" and (team_name or raw_members):
        raise RegistrationError(
            "individual_only",
            "This event accepts individual registrations only.",
            400,
        )

    team_obj: Team | None = None
    captain_email = payload["participant_email"].strip().lower()

    if team_name or raw_members:
        if not team_name:
            raise RegistrationError("team_name_required", "Please provide a team name.", 400)
        # Validate member uniqueness (captain + additional members)
        seen_emails = {captain_email}
        normalized_members: list[dict] = []
        for idx, member in enumerate(raw_members):
            m_email = member["email"].strip().lower()
            if m_email in seen_emails:
                raise RegistrationError(
                    "duplicate_team_member",
                    f"Duplicate team member email detected: {m_email}.",
                    400,
                    details={"member_index": idx},
                )
            seen_emails.add(m_email)
            normalized_members.append(
                {
                    "full_name": member["full_name"].strip(),
                    "email": m_email,
                    "phone": member["phone"].strip(),
                    "college": member["college"].strip(),
                    "academic_year": member["academic_year"].strip(),
                    "branch": member["branch"].strip(),
                }
            )

        total_size = 1 + len(normalized_members)
        if event.min_team_size is not None and total_size < event.min_team_size:
            raise RegistrationError(
                "team_too_small",
                f"This event requires at least {event.min_team_size} team member(s), including the captain.",
                400,
            )
        if event.max_team_size is not None and total_size > event.max_team_size:
            raise RegistrationError(
                "team_too_large",
                f"This event allows at most {event.max_team_size} team member(s), including the captain.",
                400,
            )

        # Ensure no team member email already participates in an active registration for this event
        existing_member_clash = db.session.execute(
            select(TeamMember.email)
            .join(Team, TeamMember.team_id == Team.id)
            .join(Registration, Registration.team_id == Team.id)
            .where(
                Registration.event_id == event.id,
                Registration.status != "cancelled",
                TeamMember.email.in_(seen_emails),
            )
        ).scalars().first()
        if existing_member_clash:
            raise RegistrationError(
                "member_already_registered",
                f"A participant ({existing_member_clash}) is already registered on another active team for this event.",
                409,
            )

        team_obj = Team(name=team_name, event_id=event.id, owner_user_id=user.id)
        db.session.add(team_obj)
        db.session.flush()

        db.session.add(
            TeamMember(
                team_id=team_obj.id,
                full_name=payload["participant_name"].strip(),
                email=captain_email,
                phone=payload["participant_phone"].strip(),
                college=payload["college"].strip(),
                academic_year=payload["academic_year"].strip(),
                branch=payload["branch"].strip(),
                is_captain=True,
            )
        )
        for member in normalized_members:
            db.session.add(TeamMember(team_id=team_obj.id, is_captain=False, **member))

    # Determine initial registration status authoritatively on the server
    payment_required = bool(
        event.requires_payment and event.registration_fee_minor is not None and event.registration_fee_minor > 0
    )
    initial_status = "awaiting_payment" if payment_required else "confirmed"

    reg = Registration(
        reference_code=_generate_reference_code(),
        event_id=event.id,
        user_id=user.id,
        team_id=team_obj.id if team_obj else None,
        status=initial_status,
        participant_name=payload["participant_name"].strip(),
        participant_email=captain_email,
        participant_phone=payload["participant_phone"].strip(),
        college=payload["college"].strip(),
        academic_year=payload["academic_year"].strip(),
        branch=payload["branch"].strip(),
        payment_required_snapshot=payment_required,
        fee_amount_minor_snapshot=event.registration_fee_minor,
        currency_snapshot=event.currency,
        notes=(payload.get("notes") or "").strip()[:500] or None,
    )
    db.session.add(reg)
    db.session.flush()

    record_audit(
        action="registration.created",
        target_type="registration",
        target_id=reg.id,
        actor=user,
        meta={
            "reference_code": reg.reference_code,
            "event_slug": event.slug,
            "status": reg.status,
            "is_team": team_obj is not None,
        },
    )

    body = {
        "registration": serialize_registration(reg, include_event=True, include_team=True),
        "email_notification": None,
    }

    if idem_clean:
        db.session.add(
            IdempotencyKey(
                key=idem_clean,
                user_id=user.id,
                scope="create_registration",
                request_fingerprint=req_fp,
                response_status=201,
                response_body=body,
            )
        )

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise RegistrationError(
            "duplicate_registration",
            "A registration conflict occurred. Please check your dashboard for an existing registration.",
            409,
        )

    # Send confirmation email after commit so delivery failures never corrupt persistence.
    email_result = send_registration_confirmation(
        to_email=reg.participant_email,
        participant_name=reg.participant_name,
        event_name=event.name,
        reference_code=reg.reference_code,
        status=reg.status,
    )
    body["email_notification"] = email_result
    return body, 201, False
