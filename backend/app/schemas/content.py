from __future__ import annotations

from datetime import date, time
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class CreatePaymentOrderSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    registration_id: str = Field(min_length=1, max_length=36)


class SandboxSimulateSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    payment_id: str = Field(min_length=1, max_length=36)
    outcome: Literal["succeeded", "failed", "pending", "refunded"]


class IssueTicketSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    registration_id: str = Field(min_length=1, max_length=36)


class CheckInScanSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    token: str | None = Field(default=None, max_length=256)
    reference_code: str | None = Field(default=None, max_length=32)
    event_id: str | None = Field(default=None, max_length=36)
    notes: str | None = Field(default=None, max_length=300)


class ScheduleEntryWriteSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    event_id: str | None = Field(default=None, max_length=36)
    venue_id: str | None = Field(default=None, max_length=36)
    title: str = Field(min_length=2, max_length=180)
    day_date: date
    start_time: time | None = None
    end_time: time | None = None
    description: str | None = Field(default=None, max_length=2000)
    is_published: bool = False

    @model_validator(mode="after")
    def validate_times(self):
        if self.start_time and self.end_time and self.end_time <= self.start_time:
            raise ValueError("End time must be after start time.")
        return self


class AnnouncementWriteSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=3, max_length=200)
    content: str = Field(min_length=5, max_length=5000)
    audience: Literal["all", "participants", "event"] = "all"
    event_id: str | None = Field(default=None, max_length=36)
    status: Literal["draft", "published"] = "draft"


class ResultWriteSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    event_id: str = Field(min_length=1, max_length=36)
    registration_id: str | None = Field(default=None, max_length=36)
    participant_or_team_name: str = Field(min_length=2, max_length=180)
    rank: int | None = Field(default=None, ge=1, le=500)
    score: Decimal | None = None
    remarks: str | None = Field(default=None, max_length=500)
    is_published: bool = False


class SponsorWriteSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(min_length=2, max_length=150)
    tier: str | None = Field(default=None, max_length=80)
    logo_url: str | None = Field(default=None, max_length=500)
    website_url: str | None = Field(default=None, max_length=500)
    is_approved: bool = False
    display_order: int = 0

    @field_validator("logo_url", "website_url")
    @classmethod
    def check_url(cls, v: str | None) -> str | None:
        if v is None or v.strip() == "":
            return None
        s = v.strip()
        if s.startswith("/uploads/") or s.startswith("https://") or s.startswith("http://"):
            return s
        raise ValueError("URL must start with https://, http://, or /uploads/.")


class GalleryWriteSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=2, max_length=160)
    caption: str | None = Field(default=None, max_length=500)
    image_url: str = Field(min_length=1, max_length=500)
    alt_text: str = Field(min_length=3, max_length=300)
    event_id: str | None = Field(default=None, max_length=36)
    is_approved: bool = False
    display_order: int = 0


class RoleAssignSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")
    roles: list[Literal["participant", "coordinator", "check_in_staff", "admin"]] = Field(min_length=1)
