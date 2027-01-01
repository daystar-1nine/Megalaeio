# Database Backup & Recovery Procedure

## Automated Daily PostgreSQL Backups

1. Use `scripts\backup-db.ps1` (Windows) or `pg_dump` via cron/systemd timer (Linux):
   ```bash
   pg_dump --format=custom --no-owner --no-privileges \
     --file="megaleio_2027_$(date +%Y%m%d_%H%M%S).dump" \
     "$DATABASE_URL"
   ```
2. Encrypt backups at rest (e.g., age/GPG or encrypted cloud object storage) and store offsite copies outside the application server.
3. Also back up the `UPLOAD_DIR` (`media/` and `rulebooks/`) alongside every database snapshot.
4. Keep at least 14 daily snapshots during registration and hourly snapshots during the 26–27 February 2027 event window.

## Recovery Verification Drill

Never assume a backup works without testing restore into a **separate staging database**:

```powershell
# PowerShell example:
.\scripts\restore-db.ps1 -BackupFile .\backups\megaleio_2027_YYYYMMDD.dump -TargetDbUrl "postgresql+psycopg://..."
```

After restore:
1. Run `alembic current` to verify schema revision matches the running code.
2. Verify row counts for `events`, `registrations`, `payments`, `tickets`, `check_ins`, and `audit_logs`.
3. Hit `GET /api/health` and inspect an existing registration record in the staging admin dashboard.
