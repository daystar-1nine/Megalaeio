from __future__ import annotations

import json
import secrets

from flask import Blueprint, current_app, jsonify, request
from sqlalchemy import select

from app.extensions import db
from app.models import Payment, Registration
from app.schemas import parse_json_body
from app.schemas.content import CreatePaymentOrderSchema, SandboxSimulateSchema
from app.services.payment import (
    PaymentIntegrationError,
    create_payment_order,
    process_verified_webhook,
    sign_sandbox_payload,
)
from app.services.security import error_response, get_current_user, require_auth
from app.services.serialization import serialize_payment

bp = Blueprint("payments", __name__, url_prefix="/api/payments")


@bp.get("/config")
def payment_config():
    provider = current_app.config["PAYMENT_PROVIDER"]
    return jsonify(
        {
            "provider": provider,
            "enabled": provider != "none",
            "is_sandbox": provider == "sandbox",
            "currency": current_app.config["PAYMENT_CURRENCY"],
        }
    )


@bp.post("/orders")
@require_auth
def create_order():
    user = get_current_user()
    parsed, errors = parse_json_body(CreatePaymentOrderSchema)
    if errors:
        return error_response("validation_error", "Invalid payment order request.", 400, errors)

    reg = db.session.get(Registration, parsed.registration_id)
    if reg is None:
        return error_response("not_found", "Registration not found.", 404)
    if reg.user_id != user.id and not user.has_permission("payments:manage"):
        return error_response("forbidden", "You do not have permission to pay for this registration.", 403)

    try:
        payment = create_payment_order(reg, user)
    except PaymentIntegrationError as exc:
        return error_response(exc.code, exc.message, exc.status)

    return jsonify({"payment": serialize_payment(payment)}), 201


@bp.post("/webhook")
def payment_webhook():
    raw_body = request.get_data(cache=True)
    signature = request.headers.get("X-Megaleio-Signature", "")
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error_response("invalid_payload", "Webhook body must be valid JSON.", 400)
    try:
        result, status_code = process_verified_webhook(raw_body, signature, payload)
    except PaymentIntegrationError as exc:
        return error_response(exc.code, exc.message, exc.status)
    return jsonify(result), status_code


@bp.post("/sandbox/simulate")
@require_auth
def sandbox_simulate():
    """Explicitly labeled sandbox-only endpoint that signs and routes through the real HMAC webhook verifier.
    Forbidden in production. Never trusts unverified client-supplied payment amounts.
    """
    if current_app.config["PAYMENT_PROVIDER"] != "sandbox" or current_app.config["ENV_NAME"] == "production":
        return error_response(
            "sandbox_disabled",
            "Sandbox payment simulation is not enabled in this environment.",
            403,
        )

    user = get_current_user()
    parsed, errors = parse_json_body(SandboxSimulateSchema)
    if errors:
        return error_response("validation_error", "Invalid simulation request.", 400, errors)

    payment = db.session.get(Payment, parsed.payment_id)
    if payment is None:
        return error_response("not_found", "Payment order not found.", 404)
    reg = db.session.get(Registration, payment.registration_id)
    if reg is None or (reg.user_id != user.id and not user.has_permission("payments:manage")):
        return error_response("forbidden", "You do not have access to this payment order.", 403)

    if parsed.outcome == "refunded" and not user.has_permission("payments:manage"):
        return error_response("forbidden", "Only authorized administrators may simulate refunds.", 403)

    event_payload = {
        "event_id": f"sbx_evt_{secrets.token_hex(12)}",
        "provider_order_id": payment.provider_order_id,
        "provider_payment_id": payment.provider_payment_id or f"sbx_pay_{secrets.token_hex(8)}",
        "amount_minor": payment.amount_minor,
        "currency": payment.currency,
        "status": parsed.outcome,
        "failure_reason": "Simulated sandbox decline." if parsed.outcome == "failed" else None,
    }
    raw_body = json.dumps(event_payload, sort_keys=True).encode("utf-8")
    try:
        sig = sign_sandbox_payload(raw_body)
        result, status_code = process_verified_webhook(raw_body, sig, event_payload)
    except PaymentIntegrationError as exc:
        return error_response(exc.code, exc.message, exc.status)

    refreshed = db.session.get(Payment, payment.id)
    return (
        jsonify(
            {
                "sandbox": True,
                "webhook_result": result,
                "payment": serialize_payment(refreshed),
            }
        ),
        status_code,
    )


@bp.get("/registration/<registration_id>")
@require_auth
def payments_for_registration(registration_id: str):
    user = get_current_user()
    reg = db.session.get(Registration, registration_id)
    if reg is None:
        return error_response("not_found", "Registration not found.", 404)
    if reg.user_id != user.id and not user.has_permission("payments:manage"):
        return error_response("forbidden", "Access denied.", 403)
    rows = db.session.execute(
        select(Payment)
        .where(Payment.registration_id == reg.id)
        .order_by(Payment.created_at.desc())
    ).scalars().all()
    return jsonify({"payments": [serialize_payment(p) for p in rows]})
