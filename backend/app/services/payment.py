from __future__ import annotations

import hashlib
import hmac
import secrets
from abc import ABC, abstractmethod

from flask import current_app
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.extensions import db
from app.models import Payment, PaymentWebhookEvent, Registration
from app.models.base import utc_now
from app.services.audit import record_audit


class PaymentIntegrationError(Exception):
    def __init__(self, code: str, message: str, status: int = 400):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status


class BasePaymentProvider(ABC):
    name: str
    is_sandbox: bool

    @abstractmethod
    def create_order(self, payment: Payment, registration: Registration) -> dict:
        raise NotImplementedError

    @abstractmethod
    def verify_webhook_signature(self, raw_body: bytes, signature_header: str) -> bool:
        raise NotImplementedError


class UnconfiguredPaymentProvider(BasePaymentProvider):
    name = "none"
    is_sandbox = False

    def create_order(self, payment: Payment, registration: Registration) -> dict:
        raise PaymentIntegrationError(
            "payments_not_configured",
            "Online payments are not currently enabled. Please wait for official institutional payment instructions.",
            503,
        )

    def verify_webhook_signature(self, raw_body: bytes, signature_header: str) -> bool:
        return False


class SandboxPaymentProvider(BasePaymentProvider):
    """Clearly labeled sandbox adapter for development/staging tests.
    NEVER enabled in production and NEVER treats a browser redirect as proof of payment.
    """

    name = "sandbox"
    is_sandbox = True

    def create_order(self, payment: Payment, registration: Registration) -> dict:
        order_id = f"sbx_order_{secrets.token_hex(10)}"
        return {
            "provider_order_id": order_id,
            "amount_minor": payment.amount_minor,
            "currency": payment.currency,
            "is_sandbox": True,
            "instructions": (
                "SANDBOX MODE ONLY: No real money is charged. Use the sandbox webhook simulator "
                "or server-verified sandbox confirmation to test payment outcomes."
            ),
        }

    def verify_webhook_signature(self, raw_body: bytes, signature_header: str) -> bool:
        secret = current_app.config.get("PAYMENT_WEBHOOK_SECRET", "")
        if not secret or not signature_header:
            return False
        expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
        return hmac.compare_digest(expected, signature_header.strip())


def get_payment_provider() -> BasePaymentProvider:
    provider_name = current_app.config.get("PAYMENT_PROVIDER", "none")
    if provider_name == "sandbox":
        if current_app.config.get("ENV_NAME") == "production":
            raise PaymentIntegrationError(
                "sandbox_forbidden",
                "Sandbox payment adapter cannot run in production.",
                503,
            )
        return SandboxPaymentProvider()
    return UnconfiguredPaymentProvider()


def sign_sandbox_payload(raw_body: bytes) -> str:
    secret = current_app.config.get("PAYMENT_WEBHOOK_SECRET", "")
    if not secret:
        raise PaymentIntegrationError(
            "webhook_secret_missing",
            "PAYMENT_WEBHOOK_SECRET must be configured to sign sandbox webhooks.",
            503,
        )
    return hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()


def create_payment_order(registration: Registration, actor_user) -> Payment:
    provider = get_payment_provider()
    if provider.name == "none":
        raise PaymentIntegrationError(
            "payments_not_configured",
            "Online payments are not currently configured for this environment.",
            503,
        )

    if not registration.payment_required_snapshot or registration.fee_amount_minor_snapshot is None:
        raise PaymentIntegrationError(
            "payment_not_required",
            "This registration does not currently require online payment.",
            400,
        )

    if registration.status in {"cancelled", "rejected"}:
        raise PaymentIntegrationError(
            "registration_inactive",
            "Cannot initiate payment for a cancelled or rejected registration.",
            409,
        )

    existing_succeeded = db.session.execute(
        select(Payment).where(
            Payment.registration_id == registration.id,
            Payment.status == "succeeded",
        )
    ).scalar_one_or_none()
    if existing_succeeded:
        raise PaymentIntegrationError(
            "already_paid",
            "Payment for this registration has already been verified.",
            409,
        )

    payment = Payment(
        registration_id=registration.id,
        provider=provider.name,
        amount_minor=registration.fee_amount_minor_snapshot,
        currency=registration.currency_snapshot,
        status="pending",
        is_sandbox=provider.is_sandbox,
    )
    order_info = provider.create_order(payment, registration)
    payment.provider_order_id = order_info["provider_order_id"]
    db.session.add(payment)
    record_audit(
        action="payment.order_created",
        target_type="payment",
        target_id=payment.id,
        actor=actor_user,
        meta={
            "registration_reference": registration.reference_code,
            "provider": provider.name,
            "amount_minor": payment.amount_minor,
            "currency": payment.currency,
            "is_sandbox": payment.is_sandbox,
        },
    )
    db.session.commit()
    return payment


def process_verified_webhook(
    raw_body: bytes,
    signature_header: str,
    payload: dict,
) -> tuple[dict, int]:
    provider = get_payment_provider()
    if provider.name == "none":
        raise PaymentIntegrationError(
            "payments_not_configured",
            "Payment webhook endpoint is inactive because no payment provider is configured.",
            503,
        )

    sig_valid = provider.verify_webhook_signature(raw_body, signature_header)
    provider_event_id = str(payload.get("event_id") or "").strip()[:150]
    payload_hash = hashlib.sha256(raw_body).hexdigest()

    if not sig_valid:
        record_audit(
            action="payment.webhook_invalid_signature",
            target_type="payment_webhook",
            target_id=provider_event_id or "unknown",
            meta={"provider": provider.name, "payload_hash": payload_hash},
        )
        db.session.commit()
        raise PaymentIntegrationError(
            "invalid_signature",
            "Webhook signature verification failed.",
            401,
        )

    if not provider_event_id:
        raise PaymentIntegrationError("missing_event_id", "Webhook event_id is required.", 400)

    # Idempotency guard against duplicate webhooks
    webhook_record = PaymentWebhookEvent(
        provider=provider.name,
        provider_event_id=provider_event_id,
        payload_hash=payload_hash,
        signature_valid=True,
        processed_status="processing",
    )
    db.session.add(webhook_record)
    try:
        db.session.flush()
    except IntegrityError:
        db.session.rollback()
        return {"status": "duplicate_ignored", "event_id": provider_event_id}, 200

    order_id = str(payload.get("provider_order_id") or "").strip()
    payment_id = str(payload.get("provider_payment_id") or "").strip() or None
    event_status = str(payload.get("status") or "").strip().lower()
    amount_minor = payload.get("amount_minor")
    currency = str(payload.get("currency") or "").strip().upper()
    failure_reason = str(payload.get("failure_reason") or "").strip()[:300] or None

    payment = db.session.execute(
        select(Payment).where(Payment.provider_order_id == order_id)
    ).scalar_one_or_none()
    if payment is None:
        webhook_record.processed_status = "order_not_found"
        db.session.commit()
        raise PaymentIntegrationError("order_not_found", "Referenced payment order was not found.", 404)

    if amount_minor is None or int(amount_minor) != payment.amount_minor or currency != payment.currency:
        webhook_record.processed_status = "amount_mismatch"
        record_audit(
            action="payment.amount_mismatch",
            target_type="payment",
            target_id=payment.id,
            meta={
                "expected_amount_minor": payment.amount_minor,
                "received_amount_minor": amount_minor,
                "expected_currency": payment.currency,
                "received_currency": currency,
            },
        )
        db.session.commit()
        raise PaymentIntegrationError(
            "amount_mismatch",
            "Payment amount or currency does not match the server order.",
            400,
        )

    allowed_statuses = {"pending", "authorized", "succeeded", "failed", "refunded"}
    if event_status not in allowed_statuses:
        webhook_record.processed_status = "invalid_status"
        db.session.commit()
        raise PaymentIntegrationError("invalid_status", "Unsupported payment status.", 400)

    # Do not downgrade a succeeded payment back to failed/pending via delayed webhook.
    if payment.status == "succeeded" and event_status in {"pending", "failed", "authorized"}:
        webhook_record.processed_status = "ignored_out_of_order"
        db.session.commit()
        return {"status": "ignored_out_of_order", "payment_status": payment.status}, 200

    # Refund requires an already-succeeded payment.
    if event_status == "refunded" and payment.status != "succeeded":
        webhook_record.processed_status = "invalid_refund_transition"
        db.session.commit()
        raise PaymentIntegrationError(
            "invalid_transition",
            "Only succeeded payments can be marked refunded.",
            409,
        )

    payment.status = event_status
    if payment_id:
        payment.provider_payment_id = payment_id
    payment.failure_reason = failure_reason if event_status == "failed" else None

    reg = db.session.get(Registration, payment.registration_id)
    if event_status == "succeeded":
        payment.verified_at = utc_now()
        if reg and reg.status == "awaiting_payment":
            reg.status = "confirmed"
    elif event_status == "refunded":
        if reg and reg.status == "confirmed":
            reg.status = "cancelled"

    webhook_record.processed_status = f"applied:{event_status}"
    record_audit(
        action="payment.webhook_applied",
        target_type="payment",
        target_id=payment.id,
        meta={
            "provider_event_id": provider_event_id,
            "new_status": event_status,
            "registration_reference": reg.reference_code if reg else None,
            "is_sandbox": payment.is_sandbox,
        },
    )
    db.session.commit()
    return {
        "status": "applied",
        "payment_id": payment.id,
        "payment_status": payment.status,
        "registration_status": reg.status if reg else None,
    }, 200
