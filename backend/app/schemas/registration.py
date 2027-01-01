from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.auth import validate_phone


class TeamMemberInputSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=20)
    college: str = Field(min_length=2, max_length=200)
    academic_year: str = Field(min_length=1, max_length=50)
    branch: str = Field(min_length=1, max_length=120)

    @field_validator("phone")
    @classmethod
    def check_phone(cls, v: str) -> str:
        cleaned = validate_phone(v)
        if not cleaned:
            raise ValueError("Phone number is required.")
        return cleaned


class CreateRegistrationSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event_id: str = Field(min_length=1, max_length=36)
    participant_name: str = Field(min_length=2, max_length=150)
    participant_email: EmailStr
    participant_phone: str = Field(min_length=7, max_length=20)
    college: str = Field(min_length=2, max_length=200)
    academic_year: str = Field(min_length=1, max_length=50)
    branch: str = Field(min_length=1, max_length=120)
    team_name: str | None = Field(default=None, max_length=120)
    team_members: list[TeamMemberInputSchema] = Field(default_factory=list, max_length=30)
    notes: str | None = Field(default=None, max_length=500)

    @field_validator("participant_phone")
    @classmethod
    def check_phone(cls, v: str) -> str:
        cleaned = validate_phone(v)
        if not cleaned:
            raise ValueError("Phone number is required.")
        return cleaned


class AdminRegistrationUpdateSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["pending", "awaiting_payment", "confirmed", "cancelled", "rejected"] | None = None
    notes: str | None = Field(default=None, max_length=500)
