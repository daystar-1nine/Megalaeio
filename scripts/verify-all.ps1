# Runs all automated verification checks for MEGALEIO 2027.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Write-Host "=== Backend: ruff ==="
Push-Location "$root\backend"
.\.venv\Scripts\ruff.exe check app tests
if ($LASTEXITCODE -ne 0) { throw "Backend ruff check failed." }

Write-Host "=== Backend: pytest ==="
.\.venv\Scripts\pytest.exe
if ($LASTEXITCODE -ne 0) { throw "Backend pytest failed." }
Pop-Location

Write-Host "=== Frontend: typecheck ==="
Push-Location "$root\frontend"
npm run typecheck
if ($LASTEXITCODE -ne 0) { throw "Frontend typecheck failed." }

Write-Host "=== Frontend: lint ==="
npm run lint
if ($LASTEXITCODE -ne 0) { throw "Frontend lint failed." }

Write-Host "=== Frontend: vitest ==="
npm test
if ($LASTEXITCODE -ne 0) { throw "Frontend unit tests failed." }

Write-Host "=== Frontend: production build ==="
npm run build
if ($LASTEXITCODE -ne 0) { throw "Frontend production build failed." }
Pop-Location

Write-Host "All verification checks passed."
