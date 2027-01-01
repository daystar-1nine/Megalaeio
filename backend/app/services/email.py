from __future__ import annotations

import logging
import smtplib
from email.message import EmailMessage

from flask import current_app

logger = logging.getLogger("megaleio.email")


def send_registration_confirmation(
    to_email: str,
    participant_name: str,
    event_name: str,
    reference_code: str,
    status: str,
) -> dict:
    """Email integration boundary. Never fails or reverts a committed registration."""
    provider = current_app.config.get("EMAIL_PROVIDER", "none")
    if provider == "none":
        return {"sent": False, "provider": "none", "reason": "email_not_configured"}

    subject = f"MEGALEIO 2027 Registration Reference: {reference_code}"
    body = (
        f"Hello {participant_name},\n\n"
        f"Your registration request for {event_name} at MEGALEIO 2027 "
        f"(St. John College of Engineering and Management, Palghar) has been recorded.\n\n"
        f"Reference Code: {reference_code}\n"
        f"Current Status: {status}\n\n"
        "You can review your registration status from your Participant Dashboard.\n"
        "Dates: 26–27 February 2027 (schedules and venues will be published when confirmed).\n\n"
        "— MEGALEIO 2027 Organizing Team"
    )

    if provider == "log":
        logger.info("email_log to=%s ref=%s event=%s status=%s", to_email, reference_code, event_name, status)
        return {"sent": True, "provider": "log"}

    if provider == "smtp":
        host = current_app.config.get("SMTP_HOST", "")
        sender = current_app.config.get("EMAIL_FROM", "")
        if not host or not sender:
            logger.warning("email_smtp_misconfigured host_set=%s sender_set=%s", bool(host), bool(sender))
            return {"sent": False, "provider": "smtp", "reason": "smtp_incomplete"}
        try:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = sender
            msg["To"] = to_email
            msg.set_content(body)
            port = int(current_app.config.get("SMTP_PORT", 587))
            with smtplib.SMTP(host, port, timeout=10) as server:
                server.starttls()
                username = current_app.config.get("SMTP_USERNAME", "")
                password = current_app.config.get("SMTP_PASSWORD", "")
                if username and password:
                    server.login(username, password)
                server.send_message(msg)
            return {"sent": True, "provider": "smtp"}
        except Exception:
            logger.exception("email_send_failed ref=%s", reference_code)
            return {"sent": False, "provider": "smtp", "reason": "delivery_error"}

    return {"sent": False, "provider": provider, "reason": "unknown_provider"}
