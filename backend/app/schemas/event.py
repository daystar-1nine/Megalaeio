from __future__ import annotations

import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def _safe_url(value: str | None) -> str | None:
    if value is None or value.strip() == "":
        return None
    v = value.strip()
    if v.startswith("/uploads/") or v.startswith("https://") or v.startswith("http://"):
        return v
    raise ValueError("URL must begin with https://, http://, or /uploads/.")


class CategoryCreateSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=100)
    slug: str = Field(min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=500)
    is_poster_group: bool = False
    display_order: int = 0
    is_active: bool = True

    @field_validator("slug")
    @classmethod
    def check_slug(cls, v: str) -> str:
        s = v.strip().lower()
        if not SLUG_RE.match(s):
            raise ValueError("Slug must contain lowercase letters, numbers, and hyphens only.")
        return s


class VenueCreateSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=150)
    building: str | None = Field(default=None, max_length=120)
    room: str | None = Field(default=None, max_length=80)
    directions: str | None = Field(default=None, max_length=1000)
    is_confirmed: bool = False


class EventWriteSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=150)
    slug: str = Field(min_length=2, max_length=150)
    poster_group: str | None = Field(default=None, max_length=120)
    category_id: str | None = Field(default=None, max_length=36)
    venue_id: str | None = Field(default=None, max_length=36)
    short_summary: str | None = Field(default=None, max_length=300)
    description: str | None = Field(default=None, max_length=8000)
    rules: str | None = Field(default=None, max_length=12000)
    eligibility: str | None = Field(default=None, max_length=4000)
    participation_mode: Literal["unconfirmed", "individual", "team", "either"] = "unconfirmed"
    min_team_size: int | None = Field(default=None, ge=1, le=50)
    max_team_size: int | None = Field(default=None, ge=1, le=50)
    registration_fee_minor: int | None = Field(default=None, ge=0, le=50_000_000)
    currency: str = Field(default="INR", min_length=3, max_length=3)
    requires_payment: bool = False
    prize_details: str | None = Field(default=None, max_length=2000)
    capacity: int | None = Field(default=None, ge=1, le=100_000)
    registration_opens_at: datetime | None = None
    registration_closes_at: datetime | None = None
    registration_status: Literal["tba", "open", "closed", "full"] = "tba"
    is_published: bool = False
    banner_url: str | None = Field(default=None, max_length=500)
    rulebook_url: str | None = Field(default=None, max_length=500)
    visual_key: str = Field(default="modular", max_length=60)
    accent_color: Literal["red", "blue", "yellow"] = "blue"
    display_order: int = 0

    @field_validator("slug")
    @classmethod
    def check_slug(cls, v: str) -> str:
        s = v.strip().lower()
        if not SLUG_RE.match(s):
            raise ValueError("Slug must contain lowercase letters, numbers, and hyphens only.")
        return s

    @field_validator("banner_url", "rulebook_url")
    @classmethod
    def check_urls(cls, v: str | None) -> str | None:
        return _safe_url(v)

    @field_validator("currency")
    @classmethod
    def upper_currency(cls, v: str) -> str:
        return v.strip().upper()

    @model_validator(mode="after")
    def check_bounds(self):
        if (
            self.min_team_size is not None
            and self.max_team_size is not None
            and self.max_team_size < self.min_team_size
        ):
            raise ValueError("Maximum team size must be greater than or equal to minimum team size.")
        if (
            self.registration_opens_at is not None
            and self.registration_closes_at is not None
            and self.registration_closes_at <= self.registration_opens_at
        ):
            raise ValueError("Registration closing time must be after opening time.")
        return self


class EventPatchSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=2, max_length=150)
    poster_group: str | None = Field(default=None, max_length=120)
    category_id: str | None = Field(default=None, max_length=36)
    venue_id: str | None = Field(default=None, max_length=36)
    short_summary: str | None = Field(default=None, max_length=300)
    description: str | None = Field(default=None, max_length=8000)
    rules: str | None = Field(default=None, max_length=12000)
    eligibility: str | None = Field(default=None, max_length=4000)
    participation_mode: Literal["unconfirmed", "individual", "team", "either"] | None = None
    min_team_size: int | None = Field(default=None, ge=1, le=50)
    max_team_size: int | None = Field(default=None, ge=1, le=50)
    registration_fee_minor: int | None = Field(default=None, ge=0, le=50_000_000)
    requires_payment: bool | None = None
    prize_details: str | None = Field(default=None, max_length=2000)
    capacity: int | None = Field(default=None, ge=1, le=100_000)
    registration_opens_at: datetime | None = None
    registration_closes_at: datetime | None = None
    registration_status: Literal["tba", "open", "closed", "full"] | None = None
    is_published: bool | None = None
    banner_url: str | None = Field(default=None, max_length=500)
    rulebook_url: str | None = Field(default=None, max_length=500)
    visual_key: str | None = Field(default=None, max_length=60)
    accent_color: Literal["red", "blue", "yellow"] | None = None
    display_order: int | None = None

    @field_validator("banner_url", "rulebook_url")
    @classmethod
    def check_urls(cls, v: str | None) -> str | None:
        return _safe_url(v)


class AssignCoordinatorSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    user_id: str = Field(min_length=1, max_length=36)
