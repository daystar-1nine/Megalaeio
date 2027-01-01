# Architecture Overview

MEGALEIO 2027 uses a clean two-tier modular monolith architecture with clear frontend, REST API, and relational database boundaries. No unnecessary microservices are introduced.

## System Diagram

```
Browser (Desktop / Mobile / WebGL or SVG Fallback)
   │
   ▼  HTTPS (First-party HttpOnly session cookie + X-CSRF-Token)
Next.js 16 Frontend (App Router, TypeScript, Tailwind CSS v4, R3F/Three.js)
   │  /api/* & /uploads/* rewrite (dev) or reverse proxy (prod)
   ▼
Flask 3 REST API (Pydantic v2 validation, RBAC, rate limiting, audit logging)
   ├── Services: security, registration, payment (provider abstraction),
   │             ticket (HMAC token + atomic check-in), email boundary,
   │             csv_export (formula-injection safe), uploads (magic-byte check)
   ▼
SQLAlchemy 2 + Alembic Migrations
   └── PostgreSQL 18 (staging/production) | SQLite (zero-config local dev & unit tests)
```

## Key Architectural Decisions

1. **First-party cookie proxy:** Next.js rewrites `/api/*` to the Flask backend in development; Nginx/Caddy routes `/api/*` on the same domain in production. Session cookies stay `HttpOnly`, `SameSite=Lax`, and `Secure` (over HTTPS).
2. **Server-authoritative business logic:** Event publication, registration availability, capacity, team-size bounds, fee snapshots, payment amounts, ticket eligibility, and RBAC checks are enforced exclusively on the Flask backend.
3. **Cross-dialect database model:** All timestamps use `UTCDateTime` (stored in UTC, returned timezone-aware in both PostgreSQL and SQLite), monetary amounts use integer minor units (INR paise), and duplicate active registrations are guarded by partial unique indexes on `(event_id, user_id) WHERE status != 'cancelled'`.
4. **Offline-resilient 3D hero:** React Three Fiber uses procedural `<Lightformer>` studio lighting (no external HDR CDN fetch), plays once per session, honors `prefers-reduced-motion`, and falls back immediately to an original isometric architectural SVG (`HeroFallbackArt`) when WebGL is unavailable or fails.
5. **Strict honesty / unpublished-by-default data model:** Seed data contains only the 10 poster-listed competitions, poster contacts flagged `is_confirmed=False`, and factual FAQs. No fake sponsors, statistics, testimonials, fees, or past-edition photos exist.
