from __future__ import annotations

from tests.conftest import login_client, make_user, open_event


def test_ticket_eligibility_qr_and_atomic_duplicate_checkin(client, app):
    with app.app_context():
        make_user("p@example.com")
        make_user("staff@example.com", role="check_in_staff")
        make_user("admin@example.com", role="admin")
        paid_ev = open_event("bgmi", requires_payment=True, registration_fee_minor=15000)
        free_ev = open_event("powerlifting", requires_payment=False)
        other_ev = open_event("arm-wrestling", requires_payment=False)
        paid_id, free_id, other_id = paid_ev.id, free_ev.id, other_ev.id

    csrf = login_client(client, "p@example.com")
    # Unpaid registration cannot issue ticket
    unpaid_reg = client.post(
        "/api/registrations",
        json={
            "event_id": paid_id,
            "participant_name": "Priya Nair",
            "participant_email": "p@example.com",
            "participant_phone": "9876543210",
            "college": "SJ",
            "academic_year": "TE",
            "branch": "CS",
        },
        headers={"X-CSRF-Token": csrf},
    ).get_json()["registration"]
    assert (
        client.post(
            "/api/tickets/issue",
            json={"registration_id": unpaid_reg["id"]},
            headers={"X-CSRF-Token": csrf},
        ).status_code
        == 409
    )

    # Free confirmed registration issues ticket cleanly
    reg = client.post(
        "/api/registrations",
        json={
            "event_id": free_id,
            "participant_name": "Priya Nair",
            "participant_email": "p@example.com",
            "participant_phone": "9876543210",
            "college": "SJ",
            "academic_year": "TE",
            "branch": "CS",
        },
        headers={"X-CSRF-Token": csrf},
    ).get_json()["registration"]
    issued = client.post(
        "/api/tickets/issue",
        json={"registration_id": reg["id"]},
        headers={"X-CSRF-Token": csrf},
    )
    assert issued.status_code == 200
    ticket = issued.get_json()["ticket"]
    raw_token = ticket["token"]

    # QR SVG renders and contains no participant email/phone PII
    svg = client.get(f"/api/tickets/{ticket['id']}/qr.svg")
    assert svg.status_code == 200
    assert svg.mimetype == "image/svg+xml"
    assert b"p@example.com" not in svg.data
    assert b"9876543210" not in svg.data

    # Staff scans invalid token
    client.post("/api/auth/logout")
    s_csrf = login_client(client, "staff@example.com")
    assert (
        client.post(
            "/api/check-in/scan",
            json={"token": "bad-token"},
            headers={"X-CSRF-Token": s_csrf},
        ).status_code
        == 404
    )

    # Wrong event rejected
    assert (
        client.post(
            "/api/check-in/scan",
            json={"token": raw_token, "event_id": other_id},
            headers={"X-CSRF-Token": s_csrf},
        ).status_code
        == 409
    )

    # Valid check-in succeeds
    ok = client.post(
        "/api/check-in/scan",
        json={"token": raw_token, "event_id": free_id},
        headers={"X-CSRF-Token": s_csrf},
    )
    assert ok.status_code == 200
    assert ok.get_json()["status"] == "checked_in"

    # Duplicate scan clearly rejected
    dup = client.post(
        "/api/check-in/scan",
        json={"token": raw_token, "event_id": free_id},
        headers={"X-CSRF-Token": s_csrf},
    )
    assert dup.status_code == 409
    assert dup.get_json()["error"]["code"] == "duplicate_check_in"

    # Report reflects 1 check-in
    report = client.get("/api/check-in/report").get_json()
    assert report["total_check_ins"] == 1
