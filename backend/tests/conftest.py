from __future__ import annotations

import secrets
from pathlib import Path

import pytest
from sqlalchemy import select

from app import create_app
from app.extensions import db
from app.models import (
    Event,
    EventCoordinatorAssignment,
    Role,
    User,
    UserRole,
)
from app.seeds import seed_all
from app.services.rate_limit import rate_limiter
from app.services.security import hash_password


@pytest.fixture()
def app(tmp_path: Path):
    db_file = tmp_path / "test_megaleio.db"
    upload_dir = tmp_path / "uploads"
    rate_limiter.reset()

    application = create_app(
        env_name="testing",
        config_overrides={
            "SQLALCHEMY_DATABASE_URI": f"sqlite:///{db_file.as_posix()}",
            "SECRET_KEY": secrets.token_urlsafe(48),
            "UPLOAD_DIR": str(upload_dir),
            "PAYMENT_PROVIDER": "sandbox",
            "PAYMENT_WEBHOOK_SECRET": "test_webhook_secret_32_bytes_minimum!",
            "TICKETS_ENABLED": True,
            "EMAIL_PROVIDER": "log",
            "RATE_LIMIT_ENABLED": True,
        },
    )
    with application.app_context():
        db.create_all()
        seed_all()
        yield application
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


def make_user(email: str, password: str = "StrongPass123!", role: str = "participant", full_name: str = "Test User") -> User:
    user = User(
        email=email.lower(),
        password_hash=hash_password(password),
        full_name=full_name,
        college="St. John College of Engineering and Management, Palghar",
        academic_year="TE",
        branch="Computer",
        phone="9876543210",
        is_active=True,
    )
    db.session.add(user)
    db.session.flush()
    role_obj = db.session.execute(select(Role).where(Role.name == role)).scalar_one()
    db.session.add(UserRole(user_id=user.id, role_id=role_obj.id))
    db.session.commit()
    return user


def login_client(client, email: str, password: str = "StrongPass123!") -> str:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.get_json()
    return resp.get_json()["csrf_token"]


def open_event(slug: str, **kwargs) -> Event:
    ev = db.session.execute(select(Event).where(Event.slug == slug)).scalar_one()
    ev.registration_status = "open"
    for k, v in kwargs.items():
        setattr(ev, k, v)
    db.session.commit()
    return ev


def assign_coord(user: User, event: Event) -> None:
    db.session.add(EventCoordinatorAssignment(event_id=event.id, user_id=user.id))
    db.session.commit()
