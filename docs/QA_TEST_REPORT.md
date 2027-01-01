# MEGALEIO 2027 — Quality Assurance Test Report

## 1. Automated Verification Summary (`scripts/verify-all.ps1`)

Executed successfully on **2026-12-28** (exit code `0`).

| Suite | Tool / Command | Result |
| --- | --- | --- |
| Backend Lint | `ruff check app tests` | **Passed** (0 errors) |
| Backend Automated Tests | `pytest` (Python 3.14.4) | **20 / 20 passed** (7.10s, 0 warnings) |
| Database Migrations | Alembic clean upgrade → double idempotent seed → downgrade base → re-upgrade | **Passed** (`test_migrations.py`) |
| PostgreSQL 18 DDL Generation | `alembic upgrade head --sql` (PostgreSQL dialect) | **Verified** (`TIMESTAMP WITH TIME ZONE`, `NUMERIC(10,2)`, `JSON`, `CHECK`, partial unique index) |
| Frontend Typecheck | `tsc --noEmit` | **Passed** (0 errors) |
| Frontend Lint | `eslint .` | **Passed** (0 errors; 1 expected warning on RHF `watch()` in `RegistrationFlow.tsx`) |
| Frontend Unit Tests | `vitest run` | **9 / 9 passed** (3 files, 1.63s) |
| Frontend Production Build | `next build` (Next.js 16.5.3 Turbopack) | **Passed** (all 29 routes compiled cleanly) |

## 2. Backend Security & Edge-Case Coverage Verified

- Signup, duplicate email rejection, Argon2 login, logout revocation, expired session rejection, missing/invalid CSRF token rejection, origin checks, sliding-window login rate limiting (`429 Retry-After`).
- RBAC least privilege: participants blocked from admin/check-in/exports/role escalation; coordinators scoped strictly to assigned events and blocked from altering fees/publication status/CSV export; check-in staff limited to verification/lookup/report endpoints.
- Poster data accuracy: strictly 10 competitions seeded, `Powerlifting` & `Arm Wrestling` individually manageable with shared `Powerlifting & Arm Wrestling` poster group, zero invented fees/prizes/venues/sponsors/gallery/schedules/results, all 5 poster coordinator contacts flagged `is_confirmed=False`.
- Registration edge cases: TBA/closed/past-deadline/capacity-full rejection, email/phone validation, `Idempotency-Key` replay & mismatched-body `409`, team min/max bounds, duplicate member email within team & across active teams, cancel & re-register via partial unique index, cross-user reference access `403`, email failure isolation.
- Payment security boundary: server-authoritative amount snapshot, invalid HMAC signature `401`, amount mismatch `400`, valid HMAC webhook confirmation, duplicate webhook idempotency, delayed failure ignored after success, refund restricted to admins, `sandbox` forbidden in production config (`RuntimeError`).
- QR & check-in: unpaid/unconfirmed ticket issuance blocked, non-PII SVG QR generation, invalid token `404`, wrong event `409`, valid check-in succeeds, duplicate scan rejected (`409 duplicate_check_in`), report counter incremented.
- Admin & upload security: CSV formula injection escaping (`=`, `+`, `-`, `@`, leading space), SVG rejection, spoofed PNG magic-byte rejection, real PDF acceptance, schedule overlap conflict warnings, draft vs published announcements, fail-closed staging/production env checks.

## 3. Live Browser QA (`http://127.0.0.1:3000` + Waitress `127.0.0.1:5000`)

Executed via automated browser subagent against the running production Next.js build and seeded Flask API:
- **Homepage (1440×900):** Verified `MEGALEIO 2027`, `Build. Break. Innovate.`, `St. John College of Engineering and Management, Palghar`, `26–27 February 2027`, date-based countdown (`60 DAYS`, start time TBA, `Asia/Kolkata`), WebGL 3D modular sculpture `<canvas>` (`592×470`) with `Replay assembly` button, `MEGAHACK 7.0` (`Software | Hardware`), all 10 competitions, schedule TBA notice, footer, zero fake sponsors/photos, and zero console errors or failed API/asset requests.
- **Events (`/events`):** All 10 competitions listed; searching `"Robo"` narrowed to `Robomaze` & `Robosoccer` with URL `?q=Robo`, persisted across full reload, and reset cleanly via `Clear filters`.
- **Event Detail (`/events/powerlifting`):** Confirmed `Powerlifting & Arm Wrestling` badge, `Details to be announced` for unconfirmed fields, and non-clickable gated registration status (`Registration opens once announced`).
- **Informational & Error Routes:** `/schedule`, `/sponsors`, `/about`, `/gallery`, `/contact` (all 5 poster coordinators flagged `Pending confirmation`, 0 email/social links), `/faq`, `/privacy`, `/terms`, and branded HTTP `404` on `/nonexistent-route`.
- **Auth & Dashboard:** Created temporary participant account, verified `/dashboard` greeting and `/dashboard/schedule`, signed out, verified session revoked and `/dashboard` prompts sign-in. Temporary QA account was deleted from `backend/instance/megaleio_dev.db` afterwards.
- **Mobile (390×844):** Zero horizontal overflow detected; mobile drawer opens and closes cleanly; fixed bottom Register bar stays clear of main headings.

## 4. Defects Found & Fixed During QA

1. **Auth state cache leak under shared Flask app contexts:** `load_current_session()` originally cached auth on `flask.g` (app-context-scoped), which leaked across sequential test requests inside a shared `with app.app_context():`. Fixed by caching strictly on `request` (`_megaleio_auth_*`).
2. **Cache-Control header typo in `backend/app/__init__.py`:** Replaced a buggy conditional with explicit `request.path.startswith(...)` check applying `Cache-Control: no-store` to private API routes (`/api/auth`, `/api/admin`, `/api/registrations`, `/api/tickets`, `/api/payments`, `/api/check-in`).
3. **ESLint 9 / Next.js 16 flat config & React 19 hook rules:** Switched `eslint.config.mjs` to native flat config exports and refactored 17 `react-hooks/set-state-in-effect` patterns across layout, 3D hero, countdown, dashboard, and admin pages (using `useSyncExternalStore`, derived state, and async effect cancellation flags).
4. **Mobile footer padding overlap:** Visual inspection at `390×844` showed the fixed bottom `Register` bar overlapping the bottom copyright line in the footer. Updated `SiteFooter.tsx` mobile bottom padding from `pb-24` to `pb-36 lg:pb-14`.

## 5. Known Limitations & Remaining Unexecuted Checks

- **Live PostgreSQL 18 runtime execution:** PostgreSQL 18 Windows service is running, but app credentials were not provided; migrations were executed end-to-end on SQLite and DDL was checked offline against the PostgreSQL dialect. Re-run `alembic upgrade head` and `pytest` against a real PostgreSQL 18 staging database before public launch.
- **External integrations untested live:** SMTP email delivery, live approved payment gateway APIs, and hardware camera QR scanner UX await institutional credentials/devices.
- **Core Web Vitals / Lighthouse field metrics:** LCP/INP/CLS targets (`<=2.5s`, `<=200ms`, `<=0.1`) have not been measured under throttled real-device mobile networks or field traffic yet.
- **Automated Playwright browser suite:** Live browser flows were executed via the browser QA agent; adding a committed Playwright CI suite is recommended once event registrations are opened in staging.
- **Multi-worker distributed rate limiting:** Current rate limiter is thread-safe per worker; add Nginx `limit_req` or Redis-backed storage when running multiple Gunicorn workers.
- **Offline QR check-in:** Intentionally not enabled or claimed; check-in requires an online server-verified connection.
- **Visual mobile re-screenshot after footer padding fix:** `SiteFooter.tsx` was updated from `pb-24` to `pb-36 lg:pb-14` and rebuilt cleanly via `next build`, though not re-screenshotted in the browser after the single CSS utility tweak.
