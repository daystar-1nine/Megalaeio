# Security & Privacy Baseline

## Implemented Controls

- **Password hashing:** Argon2id via `argon2-cffi` (zero plaintext passwords).
- **Session management:** 256-bit random opaque tokens hashed with SHA-256 before database storage, delivered via `HttpOnly`, `SameSite=Lax`, `Secure` (env-controlled in staging/production) cookies. Logout sets `revoked_at`. Auth cache is strictly `request`-scoped (never `g`-scoped).
- **CSRF protection:** Every unsafe authenticated request (`POST`/`PUT`/`PATCH`/`DELETE`) verifies `X-CSRF-Token` against the DB session token using `hmac.compare_digest`. Unauthenticated auth mutations verify `Origin` against the explicit CORS allowlist.
- **CORS:** Explicit allowlist (`CORS_ORIGINS`); `*` raises a startup error because credentialed cookies are enabled.
- **RBAC (Least Privilege):** Server-side permission decorators guard every protected route. Coordinators are scoped strictly to assigned `event_id` rows and blocked from altering fees, publication status, or exporting CSVs. Check-in staff are limited to verification/lookup/report endpoints.
- **Rate limiting:** Thread-safe sliding-window rate limiter protects signup, login, registration submission, and check-in scan endpoints. *(Note: in multi-worker production, pair with Nginx `limit_req` or Redis-backed limiting.)*
- **SQL injection & XSS:** Parameterized SQLAlchemy ORM queries exclusively; Pydantic v2 `extra="forbid"` strict schemas; React JSX auto-escaping; SVG uploads blocked; uploaded PNG/JPEG/WEBP/PDF verified by magic bytes and stored under UUID filenames outside executable code paths with `X-Content-Type-Options: nosniff`.
- **CSV formula injection protection:** `sanitize_csv_cell` prefixes any value starting with `=`, `+`, `-`, `@`, `\t`, `\r`, or `\n` (including after leading spaces) with `'`.
- **Payment safety:** Amount/currency taken strictly from DB snapshots; HMAC-SHA256 webhook verification with `hmac.compare_digest`; idempotency table; out-of-order delayed failure ignored after success; `PAYMENT_PROVIDER=sandbox` raises `RuntimeError` if `FLASK_ENV=production`.
- **QR privacy:** QR SVGs encode only the opaque 64-hex-character HMAC-derived token (zero participant email/phone PII). Raw tokens are never stored in the database.
- **Production fail-closed config:** Staging/production startup refuses missing or weak `SECRET_KEY` (<32 chars) or placeholder `DATABASE_URL`.
- **Security headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security` (when `SESSION_COOKIE_SECURE=true`), and `Cache-Control: no-store` on private API endpoints.
- **Robots & Indexing:** `/admin`, `/dashboard`, `/register/confirmation/`, and `/api/` are disallowed in `robots.ts`.

## Known Production Hardening Items (Before Public Launch)

- Add a Content Security Policy (CSP) tailored to the final hosting domain and approved analytics/payment origins.
- Configure reverse-proxy / Redis distributed rate limiting if running multiple Gunicorn workers.
- Complete institutional legal review of the Privacy Notice, retention period, deletion workflow, and Terms & Policies.
- Enable SMTP email delivery (`EMAIL_PROVIDER=smtp`) with SPF/DKIM/DMARC records if confirmation emails are required.
