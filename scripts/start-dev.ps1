# Starts MEGALEIO 2027 Flask API (port 5000) and Next.js frontend (port 3000) in separate windows.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "Set-Location '$root\backend'; .\.venv\Scripts\flask.exe --app wsgi.py run --port 5000"
)

Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "Set-Location '$root\frontend'; npm run dev"
)

Write-Host "Started backend on http://localhost:5000 and frontend on http://localhost:3000"
