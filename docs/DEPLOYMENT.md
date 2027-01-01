# Deployment Guide (Staging & Production)

## 1. Prerequisites

- PostgreSQL 18 (dedicated least-privilege application user — never superuser in app config).
- Python 3.12+ (tested on 3.14.4) with Gunicorn (Linux) or Waitress (Windows).
- Node.js 22+ (tested on 25.9.0) for Next.js production build.
- TLS/HTTPS termination via Nginx, Caddy, or managed cloud ingress.

## 2. Environment Variables

Copy `.env.example` and populate real secrets outside Git:

- `FLASK_ENV=production` (or `staging`)
- `SECRET_KEY=<64-char random URL-safe secret>`
- `DATABASE_URL=postgresql+psycopg://megaleio_app:<STRONG_PASSWORD>@<DB_HOST>:5432/megaleio_2027`
- `CORS_ORIGINS=https://megaleio.example.edu` (exact production origin)
- `SESSION_COOKIE_SECURE=true`
- `TRUSTED_PROXIES=1` (when behind Nginx/Caddy)
- `PAYMENT_PROVIDER=none` (keep `none` until institution approves gateway & policies)
- `TICKETS_ENABLED=false` (set `true` only once check-in workflow is approved)
- `NEXT_PUBLIC_SITE_URL=https://megaleio.example.edu`
- `BACKEND_INTERNAL_URL=http://127.0.0.1:5000` (for Next.js SSR internal fetches)

## 3. Database Migration & Initial Seed

```bash
cd backend
alembic upgrade head
flask --app wsgi.py seed-db
flask --app wsgi.py create-admin
```

Verify `DATABASE_URL` connects cleanly and `/api/health` returns `{"status": "ok", "database": "connected"}`.

## 4. Process Startup

**Backend (Linux Gunicorn):**
```bash
gunicorn -w 2 -b 127.0.0.1:5000 --timeout 60 wsgi:app
```

**Backend (Windows Waitress):**
```powershell
waitress-serve --host=127.0.0.1 --port=5000 wsgi:app
```

**Frontend (Next.js production build):**
```bash
cd frontend
npm ci
npm run build
npm run start
```

## 5. Reverse Proxy Routing (Nginx Example)

Route `/api/` and `/uploads/` to `http://127.0.0.1:5000` and `/` to `http://127.0.0.1:3000` under the same HTTPS domain so session cookies stay first-party.
- Set `X-Forwarded-For`, `X-Forwarded-Proto https`, and `Host`.
- Apply `limit_req` on `/api/auth/login` and `/api/auth/signup`.
- Serve HTTPS only (redirect HTTP 80 -> HTTPS 443) and keep `client_max_body_size 6m`.
