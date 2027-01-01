from __future__ import annotations

import io

import pytest

from app.config import build_config
from app.services.csv_export import sanitize_csv_cell
from tests.conftest import login_client, make_user, open_event


def test_csv_formula_injection_sanitized(client, app):
    assert sanitize_csv_cell("=CMD|' /C calc'!A0") == "'=CMD|' /C calc'!A0"
    assert sanitize_csv_cell(" +SUM(A1:A2)") == "' +SUM(A1:A2)"
    assert sanitize_csv_cell("@RISK") == "'@RISK"
    assert sanitize_csv_cell("Normal Name") == "Normal Name"

    with app.app_context():
        make_user("admin@example.com", role="admin")
        make_user("evil@example.com")
        ev = open_event("line-follower")
        ev_id = ev.id

    u_csrf = login_client(client, "evil@example.com")
    client.post(
        "/api/registrations",
        json={
            "event_id": ev_id,
            "participant_name": "=HYPERLINK(\"http://evil\")",
            "participant_email": "evil@example.com",
            "participant_phone": "9876543210",
            "college": "+MALICIOUS",
            "academic_year": "TE",
            "branch": "CS",
        },
        headers={"X-CSRF-Token": u_csrf},
    )
    client.post("/api/auth/logout")

    login_client(client, "admin@example.com")
    csv_res = client.get("/api/admin/registrations/export")
    assert csv_res.status_code == 200
    text = csv_res.data.decode("utf-8")
    assert "'=HYPERLINK" in text
    assert "'+MALICIOUS" in text


def test_upload_rejects_svg_and_spoofed_png_and_accepts_real_pdf(client, app):
    with app.app_context():
        make_user("admin@example.com", role="admin")
    a_csrf = login_client(client, "admin@example.com")

    # SVG rejected
    r_svg = client.post(
        "/api/admin/uploads",
        data={"kind": "media", "file": (io.BytesIO(b"<svg><script>alert(1)</script></svg>"), "xss.svg")},
        content_type="multipart/form-data",
        headers={"X-CSRF-Token": a_csrf},
    )
    assert r_svg.status_code == 400

    # Spoofed PNG rejected
    r_fake = client.post(
        "/api/admin/uploads",
        data={"kind": "media", "file": (io.BytesIO(b"not a real png"), "fake.png")},
        content_type="multipart/form-data",
        headers={"X-CSRF-Token": a_csrf},
    )
    assert r_fake.status_code == 400

    # Real PDF rulebook accepted
    r_pdf = client.post(
        "/api/admin/uploads",
        data={"kind": "rulebook", "file": (io.BytesIO(b"%PDF-1.7\n%test\n"), "rules.pdf")},
        content_type="multipart/form-data",
        headers={"X-CSRF-Token": a_csrf},
    )
    assert r_pdf.status_code == 201
    assert r_pdf.get_json()["url"].startswith("/uploads/rulebooks/")


def test_schedule_conflict_detection_and_announcements(client, app):
    with app.app_context():
        make_user("admin@example.com", role="admin")
    a_csrf = login_client(client, "admin@example.com")

    venue_id = client.post(
        "/api/admin/venues",
        json={"name": "Main Auditorium", "is_confirmed": True},
        headers={"X-CSRF-Token": a_csrf},
    ).get_json()["venue"]["id"]

    first = client.post(
        "/api/admin/schedules",
        json={
            "venue_id": venue_id,
            "title": "Opening Session",
            "day_date": "2027-02-26",
            "start_time": "10:00:00",
            "end_time": "12:00:00",
            "is_published": True,
        },
        headers={"X-CSRF-Token": a_csrf},
    )
    assert first.status_code == 201
    assert first.get_json()["conflicts"] == []

    second = client.post(
        "/api/admin/schedules",
        json={
            "venue_id": venue_id,
            "title": "Overlapping Session",
            "day_date": "2027-02-26",
            "start_time": "11:00:00",
            "end_time": "13:00:00",
            "is_published": False,
        },
        headers={"X-CSRF-Token": a_csrf},
    )
    assert second.status_code == 201
    assert len(second.get_json()["conflicts"]) == 1

    # Draft announcement hidden from public; published visible
    client.post(
        "/api/admin/announcements",
        json={"title": "Draft Notice", "content": "Hidden draft notice.", "status": "draft"},
        headers={"X-CSRF-Token": a_csrf},
    )
    client.post(
        "/api/admin/announcements",
        json={"title": "Public Notice", "content": "Visible announcement.", "status": "published"},
        headers={"X-CSRF-Token": a_csrf},
    )
    pub = client.get("/api/announcements").get_json()["announcements"]
    assert [a["title"] for a in pub] == ["Public Notice"]


def test_production_env_guards(monkeypatch):
    monkeypatch.delenv("SECRET_KEY", raising=False)
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://u:p@localhost/db")
    with pytest.raises(RuntimeError, match="SECRET_KEY"):
        build_config("production")

    monkeypatch.setenv("SECRET_KEY", "S" * 48)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    with pytest.raises(RuntimeError, match="DATABASE_URL"):
        build_config("production")
