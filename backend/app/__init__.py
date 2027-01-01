from __future__ import annotations

import logging
import os
from pathlib import Path

import click
from dotenv import load_dotenv
from flask import Flask, request, send_from_directory
from flask_cors import CORS
from sqlalchemy import select
from werkzeug.exceptions import HTTPException

from app.config import build_config
from app.extensions import db
from app.models import Role, User, UserRole
from app.routes import (
    admin,
    announcements,
    auth,
    check_in,
    events,
    health,
    payments,
    registrations,
    results,
    schedules,
    teams,
    tickets,
)
from app.seeds import seed_all
from app.services.security import error_response, hash_password


def _configure_logging(level_name: str) -> None:
    logging.basicConfig(
        level=getattr(logging, level_name, logging.INFO),
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )


def create_app(env_name: str | None = None, config_overrides: dict | None = None) -> Flask:
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
    app = Flask(__name__)
    cfg = build_config(env_override=env_name, overrides=config_overrides)
    app.config.from_object(cfg)

    _configure_logging(app.config.get("LOG_LEVEL", "INFO"))

    # Ensure instance & upload directories exist for local/SQLite dev
    if app.config["SQLALCHEMY_DATABASE_URI"].startswith("sqlite"):
        (Path(__file__).resolve().parent.parent / "instance").mkdir(parents=True, exist_ok=True)
    Path(app.config["UPLOAD_DIR"]).mkdir(parents=True, exist_ok=True)

    db.init_app(app)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
        allow_headers=["Content-Type", "X-CSRF-Token", "Idempotency-Key", "X-Megaleio-Signature"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )

    # Register blueprints
    for bp in (
        health.bp,
        auth.bp,
        events.bp,
        registrations.bp,
        teams.bp,
        payments.bp,
        schedules.bp,
        tickets.bp,
        check_in.bp,
        announcements.bp,
        results.bp,
        admin.bp,
    ):
        app.register_blueprint(bp)

    # Safe upload serving (only validated raster images & PDFs saved under random names)
    @app.get("/uploads/<subfolder>/<path:filename>")
    def serve_upload(subfolder: str, filename: str):
        if subfolder not in {"media", "rulebooks"}:
            return error_response("not_found", "File not found.", 404)
        base_dir = Path(app.config["UPLOAD_DIR"]).resolve()
        target_dir = (base_dir / subfolder).resolve()
        if not target_dir.is_relative_to(base_dir):
            return error_response("not_found", "File not found.", 404)
        resp = send_from_directory(target_dir, filename)
        resp.headers["X-Content-Type-Options"] = "nosniff"
        if subfolder == "rulebooks":
            resp.headers["Content-Disposition"] = f'inline; filename="{Path(filename).name}"'
        return resp

    # Security response headers
    @app.after_request
    def apply_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        private_prefixes = ("/api/auth", "/api/admin", "/api/registrations", "/api/tickets", "/api/payments", "/api/check-in")
        if any(request.path.startswith(p) for p in private_prefixes):
            response.headers["Cache-Control"] = "no-store"
        if app.config.get("SESSION_COOKIE_SECURE"):
            response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        return response

    # Centralized safe error handlers (never expose stack traces or secrets)
    @app.errorhandler(404)
    def handle_404(_err):
        return error_response("not_found", "The requested resource was not found.", 404)

    @app.errorhandler(405)
    def handle_405(_err):
        return error_response("method_not_allowed", "HTTP method is not permitted for this endpoint.", 405)

    @app.errorhandler(413)
    def handle_413(_err):
        return error_response(
            "payload_too_large",
            f"Upload exceeds the maximum allowed size of {app.config['MAX_UPLOAD_MB']} MB.",
            413,
        )

    @app.errorhandler(HTTPException)
    def handle_http_exception(exc: HTTPException):
        return error_response("http_error", exc.description or "Request failed.", exc.code or 500)

    @app.errorhandler(Exception)
    def handle_unexpected(exc: Exception):
        app.logger.exception("unhandled_exception: %s", type(exc).__name__)
        db.session.rollback()
        return error_response("internal_error", "An unexpected server error occurred.", 500)

    # CLI commands
    @app.cli.command("seed-db")
    def seed_db_command():
        """Idempotently seed roles, permissions, 10 poster competitions, poster contacts, and factual FAQs."""
        counts = seed_all()
        click.echo(f"Seed complete: {counts}")

    @app.cli.command("create-admin")
    def create_admin_command():
        """Create or promote an administrator account from environment variables or interactive prompt."""
        email = (os.getenv("BOOTSTRAP_ADMIN_EMAIL") or click.prompt("Admin email")).strip().lower()
        name = (os.getenv("BOOTSTRAP_ADMIN_NAME") or click.prompt("Admin full name")).strip()
        password = os.getenv("BOOTSTRAP_ADMIN_PASSWORD") or click.prompt(
            "Admin password (min 12 chars)", hide_input=True, confirmation_prompt=True
        )
        if len(password) < 12:
            raise click.ClickException("Administrator password must be at least 12 characters long.")

        seed_all()
        admin_role = db.session.execute(select(Role).where(Role.name == "admin")).scalar_one()
        user = db.session.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if user is None:
            user = User(
                email=email,
                full_name=name,
                password_hash=hash_password(password),
                is_active=True,
            )
            db.session.add(user)
            db.session.flush()
            click.echo(f"Created admin user {email}")
        else:
            user.password_hash = hash_password(password)
            user.is_active = True
            click.echo(f"Updated existing user {email} with admin role")

        existing_link = db.session.execute(
            select(UserRole).where(UserRole.user_id == user.id, UserRole.role_id == admin_role.id)
        ).scalar_one_or_none()
        if existing_link is None:
            db.session.add(UserRole(user_id=user.id, role_id=admin_role.id))
        db.session.commit()
        click.echo("Administrator ready.")

    return app
