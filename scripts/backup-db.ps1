param(
  [Parameter(Mandatory = $true)]
  [string]$PgConnectionUri,
  [string]$OutputDir = "$PSScriptRoot\..\backups"
)
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $OutputDir "megaleio_2027_$timestamp.dump"

$pgDump = "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe"
if (-not (Test-Path $pgDump)) { $pgDump = "pg_dump" }

& $pgDump --format=custom --no-owner --no-privileges --file="$outFile" "$PgConnectionUri"
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE" }
Write-Host "Backup written to $outFile"
