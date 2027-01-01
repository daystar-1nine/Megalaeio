from __future__ import annotations

import hashlib
import hmac
import secrets

from flask import current_app
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import CheckIn, Payment, Registration, Ticket, User
from app.models.base import new_id, utc_now
from app.services.audit import record_audit


class TicketError(Exception):
    def __init__(self, code: str, message: str, status: int = 400, extra: dict | None = None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.extra = extra


def derive_ticket_token(ticket_id: str, nonce: str, registration_id: str) -> str:
    secret = current_app.config["SECRET_KEY"].encode("utf-8")
    msg = f"mgl27-ticket:{ticket_id}:{nonce}:{registration_id}".encode("utf-8")
    return hmac.new(secret, msg, hashlib.sha256).hexdigest()


def hash_ticket_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def is_registration_ticket_eligible(registration: Registration) -> tuple[bool, str | None]:
    if not current_app.config.get("TICKETS_ENABLED", False):
        return False, "QR ticket issuance is not currently enabled."
    if registration.status != "confirmed":
        return False, "Registration must be confirmed before a ticket can be issued."
    if registration.payment_required_snapshot:
        paid = db.session.execute(
            select(Payment).where(
                Payment.registration_id == registration.id,
                Payment.status == "succeeded",
            )
        ).scalar_one_or_none()
        if paid is None:
            return False, "Verified payment is required before issuing a ticket for this registration."
    return True, None


def issue_ticket_for_registration(registration: Registration, actor: User | None = None) -> tuple[Ticket, str]:
    eligible, reason = is_registration_ticket_eligible(registration)
    if not eligible:
        raise TicketError("ticket_not_eligible", reason or "Not eligible for ticket issuance.", 409)

    existing = db.session.execute(
        select(Ticket).where(Ticket.registration_id == registration.id)
    ).scalar_one_or_none()
    if existing:
        if existing.status == "revoked":
            # Rotate nonce to reissue cleanly
            existing.token_nonce = secrets.token_hex(32)
            raw = derive_ticket_token(existing.id, existing.token_nonce, registration.id)
            existing.token_hash = hash_ticket_token(raw)
            existing.token_hint = raw[-6:].upper()
            existing.status = "active"
            existing.revoked_at = None
            existing.issued_at = utc_now()
            record_audit(
                action="ticket.reissued",
                target_type="ticket",
                target_id=existing.id,
                actor=actor,
                meta={"registration_reference": registration.reference_code},
            )
            db.session.commit()
            return existing, raw
        raw = derive_ticket_token(existing.id, existing.token_nonce, registration.id)
        return existing, raw

    ticket_id = new_id()
    nonce = secrets.token_hex(32)
    raw = derive_ticket_token(ticket_id, nonce, registration.id)
    ticket = Ticket(
        id=ticket_id,
        registration_id=registration.id,
        event_id=registration.event_id,
        token_hash=hash_ticket_token(raw),
        token_nonce=nonce,
        token_hint=raw[-6:].upper(),
        status="active",
    )
    db.session.add(ticket)
    record_audit(
        action="ticket.issued",
        target_type="ticket",
        target_id=ticket.id,
        actor=actor,
        meta={"registration_reference": registration.reference_code},
    )
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        existing = db.session.execute(
            select(Ticket).where(Ticket.registration_id == registration.id)
        ).scalar_one()
        raw = derive_ticket_token(existing.id, existing.token_nonce, registration.id)
        return existing, raw
    return ticket, raw


def revoke_ticket(ticket: Ticket, actor: User) -> Ticket:
    if ticket.status == "used":
        raise TicketError("ticket_already_used", "Cannot revoke a ticket that has already been checked in.", 409)
    ticket.status = "revoked"
    ticket.revoked_at = utc_now()
    record_audit(
        action="ticket.revoked",
        target_type="ticket",
        target_id=ticket.id,
        actor=actor,
        meta={"token_hint": ticket.token_hint},
    )
    db.session.commit()
    return ticket


def perform_atomic_check_in(
    *,
    staff_user: User,
    token: str | None = None,
    reference_code: str | None = None,
    event_id: str | None = None,
    notes: str | None = None,
) -> tuple[CheckIn, Registration, Ticket]:
    if not current_app.config.get("TICKETS_ENABLED", False):
        raise TicketError("tickets_disabled", "Check-in is not currently enabled.", 503)

    method = "qr" if token else "manual"
    ticket: Ticket | None = None
    reg: Registration | None = None

    if token:
        digest = hash_ticket_token(token.strip())
        ticket = db.session.execute(
            select(Ticket).where(Ticket.token_hash == digest)
        ).scalar_one_or_none()
        if ticket is None:
            record_audit(
                action="check_in.invalid_token",
                target_type="ticket",
                target_id="invalid",
                actor=staff_user,
                meta={"method": "qr"},
            )
            db.session.commit()
            raise TicketError("invalid_ticket", "Ticket token is invalid or unrecognized.", 404)
        reg = db.session.get(Registration, ticket.registration_id)
    elif reference_code:
        reg = db.session.execute(
            select(Registration).where(Registration.reference_code == reference_code.strip().upper())
        ).scalar_one_or_none()
        if reg is None:
            raise TicketError("registration_not_found", "Registration reference not found.", 404)
        ticket = db.session.execute(
            select(Ticket).where(Ticket.registration_id == reg.id)
        ).scalar_one_or_none()
        if ticket is None:
            eligible, reason = is_registration_ticket_eligible(reg)
            if not eligible:
                raise TicketError("ineligible_registration", reason or "Registration is not eligible.", 409)
            ticket, _ = issue_ticket_for_registration(reg, actor=staff_user)
    else:
        raise TicketError("missing_identifier", "Provide either a QR token or registration reference.", 400)

    if reg is None:
        raise TicketError("registration_not_found", "Associated registration not found.", 404)

    if event_id and ticket.event_id != event_id:
        raise TicketError(
            "wrong_event",
            "This ticket belongs to a different event.",
            409,
            extra={"ticket_event_id": ticket.event_id},
        )

    if ticket.status == "revoked":
        raise TicketError("ticket_revoked", "This ticket has been revoked and cannot be used for entry.", 409)

    if reg.status != "confirmed":
        raise TicketError(
            "registration_not_confirmed",
            f"Registration status is '{reg.status}'. Only confirmed registrations may check in.",
            409,
        )

    if reg.payment_required_snapshot:
        paid = db.session.execute(
            select(Payment).where(
                Payment.registration_id == reg.id,
                Payment.status == "succeeded",
            )
        ).scalar_one_or_none()
        if paid is None:
            raise TicketError(
                "payment_pending",
                "Payment has not been verified for this registration.",
                409,
            )

    existing_check_in = db.session.execute(
        select(CheckIn).where(CheckIn.ticket_id == ticket.id)
    ).scalar_one_or_none()
    if existing_check_in or ticket.status == "used":
        raise TicketError(
            "duplicate_check_in",
            "This ticket has already been checked in.",
            409,
            extra={
                "checked_in_at": existing_check_in.checked_in_at.isoformat()
                if existing_check_in
                else None,
                "reference_code": reg.reference_code,
            },
        )

    check_in = CheckIn(
        ticket_id=ticket.id,
        registration_id=reg.id,
        event_id=reg.event_id,
        checked_in_by_user_id=staff_user.id,
        method=method,
        notes=notes[:300] if notes else None,
    )
    ticket.status = "used"
    db.session.add(check_in)
    record_audit(
        action="check_in.completed",
        target_type="check_in",
        target_id=check_in.id,
        actor=staff_user,
        meta={
            "reference_code": reg.reference_code,
            "event_id": reg.event_id,
            "method": method,
        },
    )
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        existing_ci = db.session.execute(
            select(CheckIn).where(CheckIn.ticket_id == ticket.id)
        ).scalar_one_or_none()
        raise TicketError(
            "duplicate_check_in",
            "This ticket has already been checked in (concurrent scan detected).",
            409,
            extra={
                "checked_in_at": existing_ci.checked_in_at.isoformat() if existing_ci else None,
                "reference_code": reg.reference_code,
            },
        )

    return check_in, reg, ticket
