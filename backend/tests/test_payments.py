from __future__ import annotations

import hashlib
import hmac
import json

import pytest

from app.config import build_config
from tests.conftest import login_client, make_user, open_event


def _sign(body: bytes, secret: str) -> str:
    return hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()


def test_sandbox_payment_full_security_lifecycle(client, app):
    secret = app.config["PAYMENT_WEBHOOK_SECRET"]
    with app.app_context():
        make_user("payer@example.com")
        make_user("admin@example.com", role="admin")
        ev = open_event("civil-junkyard", requires_payment=True, registration_fee_minor=25000)
        ev_id = ev.id

    csrf = login_client(client, "payer@example.com")
    reg_res = client.post(
        "/api/registrations",
        json={
            "event_id": ev_id,
            "participant_name": "Dev",
            "participant_email": "payer@example.com",
            "participant_phone": "9876543210",
            "college": "SJ",
            "academic_year": "BE",
            "branch": "Civil",
        },
        headers={"X-CSRF-Token": csrf},
    )
    reg = reg_res.get_json()["registration"]
    assert reg["status"] == "awaiting_payment"
    assert reg["fee_amount_minor_snapshot"] == 25000

    # Create payment order (amount comes strictly from server DB snapshot)
    order_res = client.post(
        "/api/payments/orders",
        json={"registration_id": reg["id"]},
        headers={"X-CSRF-Token": csrf},
    )
    assert order_res.status_code == 201
    payment = order_res.get_json()["payment"]
    assert payment["amount_minor"] == 25000
    assert payment["is_sandbox"] is True

    # Invalid webhook signature rejected
    bad_payload = json.dumps(
        {
            "event_id": "evt_bad_sig",
            "provider_order_id": payment["provider_order_id"],
            "amount_minor": 25000,
            "currency": "INR",
            "status": "succeeded",
        }
    ).encode("utf-8")
    assert (
        client.post(
            "/api/payments/webhook",
            data=bad_payload,
            content_type="application/json",
            headers={"X-Megaleio-Signature": "deadbeef"},
        ).status_code
        == 401
    )

    # Amount mismatch rejected even with valid signature
    mismatch_payload = json.dumps(
        {
            "event_id": "evt_mismatch",
            "provider_order_id": payment["provider_order_id"],
            "amount_minor": 100,
            "currency": "INR",
            "status": "succeeded",
        }
    ).encode("utf-8")
    assert (
        client.post(
            "/api/payments/webhook",
            data=mismatch_payload,
            content_type="application/json",
            headers={"X-Megaleio-Signature": _sign(mismatch_payload, secret)},
        ).status_code
        == 400
    )

    # Valid webhook confirms payment & registration
    good_payload = json.dumps(
        {
            "event_id": "evt_ok_001",
            "provider_order_id": payment["provider_order_id"],
            "provider_payment_id": "sbx_pay_001",
            "amount_minor": 25000,
            "currency": "INR",
            "status": "succeeded",
        }
    ).encode("utf-8")
    sig = _sign(good_payload, secret)
    ok_res = client.post(
        "/api/payments/webhook",
        data=good_payload,
        content_type="application/json",
        headers={"X-Megaleio-Signature": sig},
    )
    assert ok_res.status_code == 200
    assert ok_res.get_json()["registration_status"] == "confirmed"

    # Duplicate webhook is idempotently ignored
    dup_res = client.post(
        "/api/payments/webhook",
        data=good_payload,
        content_type="application/json",
        headers={"X-Megaleio-Signature": sig},
    )
    assert dup_res.status_code == 200
    assert dup_res.get_json()["status"] == "duplicate_ignored"

    # Delayed failure after success is ignored out-of-order
    late_fail = json.dumps(
        {
            "event_id": "evt_late_fail",
            "provider_order_id": payment["provider_order_id"],
            "amount_minor": 25000,
            "currency": "INR",
            "status": "failed",
        }
    ).encode("utf-8")
    late_res = client.post(
        "/api/payments/webhook",
        data=late_fail,
        content_type="application/json",
        headers={"X-Megaleio-Signature": _sign(late_fail, secret)},
    )
    assert late_res.status_code == 200
    assert late_res.get_json()["status"] == "ignored_out_of_order"

    # Participant cannot simulate refund
    assert (
        client.post(
            "/api/payments/sandbox/simulate",
            json={"payment_id": payment["id"], "outcome": "refunded"},
            headers={"X-CSRF-Token": csrf},
        ).status_code
        == 403
    )

    # Admin can simulate refund
    client.post("/api/auth/logout")
    a_csrf = login_client(client, "admin@example.com")
    refund_res = client.post(
        "/api/payments/sandbox/simulate",
        json={"payment_id": payment["id"], "outcome": "refunded"},
        headers={"X-CSRF-Token": a_csrf},
    )
    assert refund_res.status_code == 200
    assert refund_res.get_json()["payment"]["status"] == "refunded"


def test_production_forbids_sandbox_payment(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", "A" * 48)
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg://u:p@localhost/db")
    monkeypatch.setenv("PAYMENT_PROVIDER", "sandbox")
    with pytest.raises(RuntimeError, match="forbidden in production"):
        build_config("production")
