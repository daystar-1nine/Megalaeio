from __future__ import annotations

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.extensions import db
from app.models.base import UTCDateTime, new_id, utc_now


class EventCategory(db.Model):
    __tablename__ = "event_categories"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_poster_group: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class Venue(db.Model):
    __tablename__ = "venues"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    building: Mapped[str | None] = mapped_column(String(120), nullable=True)
    room: Mapped[str | None] = mapped_column(String(80), nullable=True)
    directions: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_confirmed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class CoordinatorContact(db.Model):
    __tablename__ = "coordinator_contacts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    role_type: Mapped[str] = mapped_column(String(20), nullable=False)  # student | faculty
    department: Mapped[str | None] = mapped_column(String(120), nullable=True)
    is_confirmed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    source_note: Mapped[str | None] = mapped_column(String(255), nullable=True)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_public: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    __table_args__ = (
        CheckConstraint("role_type IN ('student', 'faculty')", name="coord_role_type"),
        UniqueConstraint("full_name", "phone", name="coord_name_phone_unique"),
    )


class Event(db.Model):
    __tablename__ = "events"
    __table_args__ = (
        CheckConstraint(
            "registration_status IN ('tba', 'open', 'closed', 'full')",
            name="event_reg_status",
        ),
        CheckConstraint(
            "participation_mode IN ('unconfirmed', 'individual', 'team', 'either')",
            name="event_part_mode",
        ),
        CheckConstraint(
            "accent_color IN ('red', 'blue', 'yellow')",
            name="event_accent_color",
        ),
        CheckConstraint(
            "min_team_size IS NULL OR min_team_size >= 1",
            name="event_min_team_pos",
        ),
        CheckConstraint(
            "max_team_size IS NULL OR max_team_size >= 1",
            name="event_max_team_pos",
        ),
        CheckConstraint(
            "min_team_size IS NULL OR max_team_size IS NULL OR max_team_size >= min_team_size",
            name="event_team_bounds",
        ),
        CheckConstraint(
            "registration_fee_minor IS NULL OR registration_fee_minor >= 0",
            name="event_fee_nonneg",
        ),
        CheckConstraint(
            "capacity IS NULL OR capacity >= 1",
            name="event_capacity_pos",
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    slug: Mapped[str] = mapped_column(String(150), unique=True, nullable=False, index=True)
    poster_group: Mapped[str | None] = mapped_column(String(120), nullable=True)
    category_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("event_categories.id", ondelete="SET NULL"), nullable=True
    )
    venue_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("venues.id", ondelete="SET NULL"), nullable=True
    )

    short_summary: Mapped[str | None] = mapped_column(String(300), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    rules: Mapped[str | None] = mapped_column(Text, nullable=True)
    eligibility: Mapped[str | None] = mapped_column(Text, nullable=True)

    participation_mode: Mapped[str] = mapped_column(
        String(20), nullable=False, default="unconfirmed"
    )
    min_team_size: Mapped[int | None] = mapped_column(Integer, nullable=True)
    max_team_size: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Monetary value stored in integer minor units (INR paise). NULL means TBA.
    registration_fee_minor: Mapped[int | None] = mapped_column(Integer, nullable=True)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    requires_payment: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    prize_details: Mapped[str | None] = mapped_column(Text, nullable=True)
    capacity: Mapped[int | None] = mapped_column(Integer, nullable=True)

    registration_opens_at: Mapped[object | None] = mapped_column(UTCDateTime, nullable=True)
    registration_closes_at: Mapped[object | None] = mapped_column(UTCDateTime, nullable=True)
    registration_status: Mapped[str] = mapped_column(String(20), nullable=False, default="tba")
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)

    banner_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    rulebook_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    visual_key: Mapped[str] = mapped_column(String(60), nullable=False, default="modular")
    accent_color: Mapped[str] = mapped_column(String(20), nullable=False, default="blue")
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    created_at: Mapped[object] = mapped_column(UTCDateTime, nullable=False, default=utc_now)
    updated_at: Mapped[object] = mapped_column(
        UTCDateTime, nullable=False, default=utc_now, onupdate=utc_now
    )

    category: Mapped["EventCategory | None"] = relationship()
    venue: Mapped["Venue | None"] = relationship()
    public_coordinators: Mapped[list["EventPublicCoordinator"]] = relationship(
        back_populates="event", cascade="all, delete-orphan"
    )
    staff_assignments: Mapped[list["EventCoordinatorAssignment"]] = relationship(
        back_populates="event", cascade="all, delete-orphan"
    )
    schedule_entries: Mapped[list["ScheduleEntry"]] = relationship(  # noqa: F821
        back_populates="event", cascade="all, delete-orphan"
    )


class EventCoordinatorAssignment(db.Model):
    __tablename__ = "event_coordinator_assignments"
    __table_args__ = (UniqueConstraint("event_id", "user_id", name="event_coord_user_unique"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    event_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at: Mapped[object] = mapped_column(UTCDateTime, nullable=False, default=utc_now)

    event: Mapped["Event"] = relationship(back_populates="staff_assignments")
    user: Mapped["User"] = relationship(back_populates="coordinator_assignments")  # noqa: F821


class EventPublicCoordinator(db.Model):
    __tablename__ = "event_public_coordinators"
    __table_args__ = (
        UniqueConstraint("event_id", "coordinator_contact_id", name="event_pub_coord_unique"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    event_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True
    )
    coordinator_contact_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("coordinator_contacts.id", ondelete="CASCADE"), nullable=False
    )

    event: Mapped["Event"] = relationship(back_populates="public_coordinators")
    contact: Mapped["CoordinatorContact"] = relationship()
