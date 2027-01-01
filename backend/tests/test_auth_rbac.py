from __future__ import annotations

from datetime import timedelta

from sqlalchemy import select

from app.extensions import db
from app.models import Event, UserSession
from app.models.base import utc_now
from tests.conftest import assign_coord, login_client, make_user


def test_signup_login_logout_and_csrf(client, app):
    # Signup
    res = client.post(
        "/api/auth/signup",
        json={
            "email": "student@example.com",
            "password": "SafePassword123!",
            "full_name": "Aarav Mehta",
            "college": "Test College",
            "phone": "9876543210",
        },
    )
    assert res.status_code == 201
    data = res.get_json()
    assert data["user"]["roles"] == ["participant"]
    csrf = data["csrf_token"]
    assert csrf

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/signup",
        json={
            "email": "STUDENT@example.com",
            "password": "SafePassword123!",
            "full_name": "Duplicate",
        },
    )
    assert dup.status_code == 409

    # Missing CSRF token rejected on unsafe authenticated call
    no_csrf = client.patch("/api/auth/profile", json={"college": "Updated College"})
    assert no_csrf.status_code == 403
    assert no_csrf.get_json()["error"]["code"] == "invalid_csrf_token"

    # Valid CSRF succeeds
    ok = client.patch(
        "/api/auth/profile",
        json={"college": "Updated College"},
        headers={"X-CSRF-Token": csrf},
    )
    assert ok.status_code == 200
    assert ok.get_json()["user"]["college"] == "Updated College"

    # Logout revokes session
    client.post("/api/auth/logout")
    me = client.get("/api/auth/me")
    assert me.get_json()["user"] is None


def test_expired_session_rejected(client, app):
    with app.app_context():
        make_user("exp@example.com")
    csrf = login_client(client, "exp@example.com")
    with app.app_context():
        sess = db.session.execute(select(UserSession)).scalar_one()
        sess.expires_at = utc_now() - timedelta(minutes=5)
        db.session.commit()

    resp = client.get("/api/registrations/mine")
    assert resp.status_code == 401
    assert csrf  # silence unused warning


def test_rbac_least_privilege_and_coordinator_scoping(client, app):
    with app.app_context():
        make_user("part@example.com", role="participant")
        coord = make_user("coord@example.com", role="coordinator")
        make_user("staff@example.com", role="check_in_staff")
        ev1 = db.session.execute(select(Event).where(Event.slug == "line-follower")).scalar_one()
        ev2 = db.session.execute(select(Event).where(Event.slug == "robomaze")).scalar_one()
        assign_coord(coord, ev1)
        ev1_id, ev2_id = ev1.id, ev2.id

    # Participant blocked from admin & check-in & role escalation
    p_csrf = login_client(client, "part@example.com")
    assert client.get("/api/admin/dashboard").status_code == 403
    assert client.get("/api/admin/registrations/export").status_code == 403
    assert client.post("/api/check-in/scan", json={"reference_code": "MGL27-XXXX"}, headers={"X-CSRF-Token": p_csrf}).status_code == 403
    assert client.put(
        "/api/admin/users/fake/roles",
        json={"roles": ["admin"]},
        headers={"X-CSRF-Token": p_csrf},
    ).status_code == 403
    client.post("/api/auth/logout")

    # Coordinator scoped strictly to assigned event (ev1)
    c_csrf = login_client(client, "coord@example.com")
    evs = client.get("/api/admin/events").get_json()["events"]
    assert [e["id"] for e in evs] == [ev1_id]
    # Cannot edit unassigned event
    assert client.patch(
        f"/api/admin/events/{ev2_id}",
        json={"short_summary": "Unauthorized edit"},
        headers={"X-CSRF-Token": c_csrf},
    ).status_code == 403
    # Cannot alter restricted fee/publication fields even on assigned event
    assert client.patch(
        f"/api/admin/events/{ev1_id}",
        json={"registration_fee_minor": 50000},
        headers={"X-CSRF-Token": c_csrf},
    ).status_code == 403
    # Can edit allowed summary on assigned event
    ok = client.patch(
        f"/api/admin/events/{ev1_id}",
        json={"short_summary": "Coordinator updated summary."},
        headers={"X-CSRF-Token": c_csrf},
    )
    assert ok.status_code == 200
    # Cannot export full CSV
    assert client.get("/api/admin/registrations/export").status_code == 403
    client.post("/api/auth/logout")

    # Check-in staff cannot manage events, payments, or exports
    login_client(client, "staff@example.com")
    assert client.get("/api/admin/events").status_code == 403
    assert client.get("/api/admin/payments").status_code == 403
    assert client.get("/api/admin/registrations/export").status_code == 403
    assert client.get("/api/check-in/report").status_code == 200


def test_login_rate_limiting(client, app):
    for _ in range(15):
        r = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
        assert r.status_code == 401
    blocked = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
    assert blocked.status_code == 429
    assert "Retry-After" in blocked.headers
