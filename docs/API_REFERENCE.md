# REST API Reference

All endpoints live under `/api`. Errors return a consistent JSON envelope without stack traces or secrets:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Please review the highlighted fields.",
    "details": []
  }
}
```

## Health & Public Info
- `GET /api/health` — Database connectivity & active feature flags (`payment_provider`, `tickets_enabled`).
- `GET /api/site-info` — Authoritative festival metadata and non-sensitive settings.
- `GET /api/events?q=&category=&status=&group=` — Published competitions and active categories.
- `GET /api/events/<slug>` — Detailed published event record, assigned public coordinators, and published schedules.
- `GET /api/contacts` — Poster-listed student & faculty coordinators (with `is_confirmed` flags).
- `GET /api/schedules?day=` — Published schedule entries.
- `GET /api/sponsors` — Approved sponsors only.
- `GET /api/gallery` — Approved gallery media only.
- `GET /api/faqs` — Published FAQ entries.
- `GET /api/announcements` — Public published announcements.
- `GET /api/results?event=` — Published official results only.

## Authentication (`/api/auth`)
- `POST /api/auth/signup` — Create participant account (Argon2 hash, sets session & CSRF cookies, rate-limited).
- `POST /api/auth/login` — Authenticate and issue opaque session cookie (rate-limited).
- `POST /api/auth/logout` — Revoke current session and clear cookies.
- `GET /api/auth/me` — Retrieve authenticated user, roles, permissions, and CSRF token.
- `PATCH /api/auth/profile` — Update own profile fields (requires `X-CSRF-Token`).

## Registrations & Teams
- `POST /api/registrations` — Transactional registration supporting `Idempotency-Key` header, capacity/deadline/team-limit checks, and post-commit email boundary.
- `GET /api/registrations/mine` — Participant's own registrations (with team, payments, ticket).
- `GET /api/registrations/<reference_code>` — Owner or admin access only.
- `POST /api/registrations/<reference_code>/cancel` — Owner or admin cancellation; revokes active ticket.
- `GET /api/teams/mine`, `GET /api/teams/<team_id>` — Scoped to owner, assigned coordinator, or admin.
- `GET /api/schedules/personal` — Published schedules matching participant's active registrations.

## Payments (`/api/payments`)
- `GET /api/payments/config` — Active provider (`none` or `sandbox`) and currency.
- `POST /api/payments/orders` — Create server-priced payment order from registration fee snapshot (`503` when unconfigured).
- `POST /api/payments/webhook` — HMAC-SHA256 verified, idempotent webhook processor (`X-Megaleio-Signature`).
- `POST /api/payments/sandbox/simulate` — Sandbox-only helper (forbidden in production) routing through real HMAC verifier.
- `GET /api/payments/registration/<registration_id>` — Owner or admin payment history.

## QR Tickets & Check-in
- `POST /api/tickets/issue` — Issue opaque HMAC-derived token for confirmed, paid/eligible registrations when `TICKETS_ENABLED=true`.
- `GET /api/tickets/mine` — Current participant's tickets.
- `GET /api/tickets/<ticket_id>/qr.svg` — Non-PII SVG QR code (`Cache-Control: no-store`).
- `GET /api/tickets/eligibility/<registration_id>` — Eligibility check.
- `POST /api/tickets/<ticket_id>/revoke` — Admin revocation (`tickets:manage`).
- `POST /api/check-in/scan` — Atomic single check-in by QR token or manual reference (`check_in:perform`).
- `GET /api/check-in/lookup?q=` — Manual desk search.
- `GET /api/check-in/report` — Check-in counts by event (`check_in:read_report`).

## Administration (`/api/admin`) — Strict Server-Side RBAC
- `GET /api/admin/dashboard` — Live DB metrics & recent audit events.
- `GET/POST /api/admin/events`, `PATCH /api/admin/events/<id>`, `POST /api/admin/events/<id>/coordinators`
- `POST /api/admin/categories`, `POST /api/admin/venues`, `POST /api/admin/uploads` (image/PDF magic-byte validated; SVG rejected)
- `GET /api/admin/registrations`, `PATCH /api/admin/registrations/<id>`, `GET /api/admin/registrations/export` (formula-injection safe CSV)
- `GET /api/admin/teams`, `GET /api/admin/payments`, `GET /api/admin/tickets`
- `GET/POST/PATCH/DELETE /api/admin/schedules` (returns overlap `conflicts` warnings)
- `GET/POST/PATCH /api/admin/announcements`
- `GET/POST /api/admin/sponsors`, `GET/POST /api/admin/gallery`, `GET /api/admin/contacts`
- `GET/POST /api/admin/results`
- `GET /api/admin/audit-logs`, `GET /api/admin/users`, `PUT /api/admin/users/<id>/roles`
