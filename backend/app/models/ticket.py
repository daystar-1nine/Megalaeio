from __future__ import annotations

from sqlalchemy import CheckConstraint, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.extensions import db
from app.models.base import UTCDateTime, new_id, utc_now


class Ticket(db.Model):
    __tablename__ = "tickets"
    __table_args__ = (
        CheckConstraint("status IN ('active', 'revoked', 'used')", name="ticket_status_check"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    registration_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("registrations.id", ondelete="RESTRICT"),
        unique=True,
        nullable=False,
        index=True,
    )
    event_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("events.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    # Random per-ticket nonce used with server SECRET_KEY (HMAC-SHA256) to re-derive
    # the QR token for the authenticated owner without storing raw tokens at rest.
    token_nonce: Mapped[str] = mapped_column(String(64), nullable=False)
    token_hint: Mapped[str] = mapped_column(String(12), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="active", index=True)
    issued_at: Mapped[object] = mapped_column(UTCDateTime, nullable=False, default=utc_now)
    revoked_at: Mapped[object | None] = mapped_column(UTCDateTime, nullable=True)

    registration: Mapped["Registration"] = relationship(back_populates="ticket")  # noqa: F821
    event: Mapped["Event"] = relationship()  # noqa: F821
    check_in: Mapped["CheckIn | None"] = relationship(
        back_populates="ticket", uselist=False, cascade="all, delete-orphan"
    )


class CheckIn(db.Model):
    __tablename__ = "check_ins"
    __table_args__ = (
        CheckConstraint("method IN ('qr', 'manual')", name="checkin_method_check"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    ticket_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("tickets.id", ondelete="RESTRICT"),
        unique=True,
        nullable=False,
    )
    registration_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("registrations.id", ondelete="RESTRICT"),
        unique=True,
        nullable=False,
        index=True,
    )
    event_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("events.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    checked_in_by_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    method: Mapped[str] = mapped_column(String(20), nullable=False, default="qr")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    checked_in_at: Mapped[object] = mapped_column(UTCDateTime, nullable=False, default=utc_now)

    ticket: Mapped["Ticket"] = relationship(back_populates="check_in")
    checked_in_by: Mapped["User"] = relationship()  # noqa: F821
