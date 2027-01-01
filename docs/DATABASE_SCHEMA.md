# Database Schema Summary

Managed exclusively via Alembic (`backend/migrations/versions/8d8ba73fe8b7_initial_schema.py`). Compatible with PostgreSQL 18 and SQLite 3.50+.

## Tables (23 total)

| Domain | Tables | Key Integrity & Security Constraints |
| --- | --- | --- |
| Identity & RBAC | `users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_sessions` | Unique lowercased email, Argon2 `password_hash`, SHA-256 `token_hash`, per-session `csrf_token`, `expires_at`, `revoked_at` |
| Event Catalogue | `event_categories`, `venues`, `coordinator_contacts`, `events`, `event_coordinator_assignments`, `event_public_coordinators` | Unique event `slug`, `CHECK` constraints on status/mode/accent/team bounds/non-negative fee/positive capacity, integer minor-unit fees (`registration_fee_minor`) |
| Registrations & Teams | `teams`, `team_members`, `registrations`, `idempotency_keys` | Partial unique index `ix_uq_active_registration_user_event` (`WHERE status != 'cancelled'`), unique `(team_id, email)`, unique `reference_code`, unique `(user_id, scope, key)` |
| Payments | `payments`, `payment_webhook_events` | Unique `provider_order_id` & `provider_payment_id`, unique `provider_event_id` for webhook idempotency, `CHECK` on status & non-negative amount |
| Tickets & Check-ins | `tickets`, `check_ins` | SHA-256 `token_hash` (unique), unique `check_ins.ticket_id` and `check_ins.registration_id` guaranteeing atomic single check-in at DB level |
| Festival Content | `schedule_entries`, `announcements`, `sponsors`, `gallery_items`, `faq_items`, `results`, `site_settings` | Explicit `is_published` / `is_approved` flags, `NUMERIC(10, 2)` score |
| Auditing | `audit_logs` | Non-sensitive JSON metadata (`SENSITIVE_KEYS` redacted automatically), indexed by actor, action, target, timestamp |
