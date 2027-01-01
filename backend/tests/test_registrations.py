from __future__ import annotations

from datetime import timedelta

from app.models.base import utc_now
from tests.conftest import login_client, make_user, open_event


def _base_payload(event_id: str, **extra):
    data = {
        "event_id": event_id,
        "participant_name": "Riya Sharma",
        "participant_email": "riya@example.com",
        "participant_phone": "9876543210",
        "college": "St. John College of Engineering and Management, Palghar",
        "academic_year": "SE",
        "branch": "EXTC",
    }
    data.update(extra)
    return data


def test_registration_rejects_tba_closed_and_past_deadline(client, app):
    with app.app_context():
        make_user("u1@example.com")
        tba_ev = open_event("tech-quiz", registration_status="tba")
        closed_ev = open_event(
            "robomaze",
            registration_status="open",
            registration_closes_at=utc_now() - timedelta(hours=1),
        )
        tba_id, closed_id = tba_ev.id, closed_ev.id

    csrf = login_client(client, "u1@example.com")
    r1 = client.post("/api/registrations", json=_base_payload(tba_id), headers={"X-CSRF-Token": csrf})
    assert r1.status_code == 409
    assert r1.get_json()["error"]["code"] == "registration_unavailable"

    r2 = client.post("/api/registrations", json=_base_payload(closed_id), headers={"X-CSRF-Token": csrf})
    assert r2.status_code == 409
    assert r2.get_json()["error"]["code"] == "registration_closed"


def test_validation_errors_and_idempotency_and_duplicate_protection(client, app):
    with app.app_context():
        make_user("u2@example.com")
        ev = open_event("bridge-it", participation_mode="individual", capacity=1)
        ev_id = ev.id

    csrf = login_client(client, "u2@example.com")
    # Invalid phone/email
    bad = client.post(
        "/api/registrations",
        json=_base_payload(ev_id, participant_email="not-an-email", participant_phone="12"),
        headers={"X-CSRF-Token": csrf},
    )
    assert bad.status_code == 400

    # Valid submission with Idempotency-Key
    payload = _base_payload(ev_id)
    first = client.post(
        "/api/registrations",
        json=payload,
        headers={"X-CSRF-Token": csrf, "Idempotency-Key": "idem-key-001"},
    )
    assert first.status_code == 201
    ref_code = first.get_json()["registration"]["reference_code"]
    assert ref_code.startswith("MGL27-")

    # Replay returns identical response with replay header
    replay = client.post(
        "/api/registrations",
        json=payload,
        headers={"X-CSRF-Token": csrf, "Idempotency-Key": "idem-key-001"},
    )
    assert replay.status_code == 201
    assert replay.headers.get("X-Idempotent-Replay") == "true"
    assert replay.get_json()["registration"]["reference_code"] == ref_code

    # Same key with changed body returns 409
    mismatch = client.post(
        "/api/registrations",
        json=_base_payload(ev_id, participant_name="Other Name"),
        headers={"X-CSRF-Token": csrf, "Idempotency-Key": "idem-key-001"},
    )
    assert mismatch.status_code == 409
    assert mismatch.get_json()["error"]["code"] == "idempotency_conflict"

    # Duplicate active registration without idempotency key fails
    dup = client.post("/api/registrations", json=payload, headers={"X-CSRF-Token": csrf})
    assert dup.status_code == 409

    # Capacity full blocks second user
    client.post("/api/auth/logout")
    with app.app_context():
        make_user("u3@example.com")
    csrf3 = login_client(client, "u3@example.com")
    full = client.post(
        "/api/registrations",
        json=_base_payload(ev_id, participant_email="u3@example.com"),
        headers={"X-CSRF-Token": csrf3},
    )
    assert full.status_code == 409
    assert full.get_json()["error"]["code"] == "event_full"

    # Unauthorized cross-user access to registration reference
    assert client.get(f"/api/registrations/{ref_code}").status_code == 403


def test_team_registration_limits_and_member_uniqueness_and_cancel_reregister(client, app):
    with app.app_context():
        make_user("cap@example.com")
        make_user("other@example.com")
        ev = open_event("robosoccer", participation_mode="team", min_team_size=2, max_team_size=3)
        ev_id = ev.id

    csrf = login_client(client, "cap@example.com")
    # Missing team name
    assert client.post("/api/registrations", json=_base_payload(ev_id), headers={"X-CSRF-Token": csrf}).status_code == 400
    # Too small (only captain = 1)
    assert client.post(
        "/api/registrations",
        json=_base_payload(ev_id, team_name="Vector Bots", team_members=[]),
        headers={"X-CSRF-Token": csrf},
    ).status_code == 400
    # Duplicate member email with captain
    dup_m = client.post(
        "/api/registrations",
        json=_base_payload(
            ev_id,
            participant_email="cap@example.com",
            team_name="Vector Bots",
            team_members=[
                {
                    "full_name": "Self",
                    "email": "cap@example.com",
                    "phone": "9999988888",
                    "college": "SJ",
                    "academic_year": "TE",
                    "branch": "IT",
                }
            ],
        ),
        headers={"X-CSRF-Token": csrf},
    )
    assert dup_m.status_code == 400

    # Valid 2-person team
    ok = client.post(
        "/api/registrations",
        json=_base_payload(
            ev_id,
            participant_email="cap@example.com",
            team_name="Vector Bots",
            team_members=[
                {
                    "full_name": "Kiran Patel",
                    "email": "kiran@example.com",
                    "phone": "9999988888",
                    "college": "SJ",
                    "academic_year": "TE",
                    "branch": "IT",
                }
            ],
        ),
        headers={"X-CSRF-Token": csrf},
    )
    assert ok.status_code == 201
    ref = ok.get_json()["registration"]["reference_code"]
    assert len(ok.get_json()["registration"]["team"]["members"]) == 2

    # Another user trying to add kiran@example.com is blocked
    client.post("/api/auth/logout")
    csrf2 = login_client(client, "other@example.com")
    clash = client.post(
        "/api/registrations",
        json=_base_payload(
            ev_id,
            participant_email="other@example.com",
            team_name="Clash Bots",
            team_members=[
                {
                    "full_name": "Kiran Duplicate",
                    "email": "kiran@example.com",
                    "phone": "9999977777",
                    "college": "SJ",
                    "academic_year": "TE",
                    "branch": "IT",
                }
            ],
        ),
        headers={"X-CSRF-Token": csrf2},
    )
    assert clash.status_code == 409
    assert clash.get_json()["error"]["code"] == "member_already_registered"

    # Cancel and re-register allowed by partial unique index
    client.post("/api/auth/logout")
    csrf = login_client(client, "cap@example.com")
    assert client.post(f"/api/registrations/{ref}/cancel", headers={"X-CSRF-Token": csrf}).status_code == 200
    rereg = client.post(
        "/api/registrations",
        json=_base_payload(
            ev_id,
            participant_email="cap@example.com",
            team_name="Vector Bots V2",
            team_members=[
                {
                    "full_name": "Neha Joshi",
                    "email": "neha@example.com",
                    "phone": "9999966666",
                    "college": "SJ",
                    "academic_year": "TE",
                    "branch": "IT",
                }
            ],
        ),
        headers={"X-CSRF-Token": csrf},
    )
    assert rereg.status_code == 201


def test_email_failure_does_not_rollback_registration(client, app, monkeypatch):
    def boom(**kwargs):
        return {"sent": False, "provider": "smtp", "reason": "delivery_error"}

    monkeypatch.setattr("app.services.registration.send_registration_confirmation", boom)
    with app.app_context():
        make_user("mail@example.com")
        ev = open_event("line-follower")
        ev_id = ev.id

    csrf = login_client(client, "mail@example.com")
    res = client.post("/api/registrations", json=_base_payload(ev_id), headers={"X-CSRF-Token": csrf})
    assert res.status_code == 201
    assert res.get_json()["email_notification"]["sent"] is False
    # Persisted in DB
    mine = client.get("/api/registrations/mine").get_json()["registrations"]
    assert len(mine) == 1
