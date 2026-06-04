# ============================================================
#  IVM - Inventory Management System | one-command launcher
#  Starts the backend (Django + SQLite) and the frontend (React/Vite),
#  each in its own window, then opens the website in your browser.
#
#  No Docker, MySQL or PostgreSQL needed - the database is the SQLite
#  file backend\db.sqlite3 (created/seeded automatically on first run).
#
#  How to run:  right-click run.ps1  >  "Run with PowerShell"
#         or :  double-click  START.bat
#         or :  powershell -ExecutionPolicy Bypass -File run.ps1
# ============================================================
$ErrorActionPreference = "Stop"
$root   = $PSScriptRoot
$python = Join-Path $root ".venv\Scripts\python.exe"

function Test-Port($port) {
    try { $c = New-Object Net.Sockets.TcpClient; $c.Connect("127.0.0.1", $port); $c.Close(); return $true }
    catch { return $false }
}

# --- locate npm / Node.js (try the common spots in order) ---
$npm = $null
$candidates = @(
    "C:\Program Files\nodejs\npm.cmd",
    "C:\Program Files (x86)\nodejs\npm.cmd"
)
$portableNode = Join-Path $env:LOCALAPPDATA "ivm-node"
if (Test-Path $portableNode) {
    $p = Get-ChildItem $portableNode -Directory -Filter "node-*" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($p) { $candidates += (Join-Path $p.FullName "npm.cmd") }
}
foreach ($c in $candidates) { if (Test-Path $c) { $npm = $c; break } }
if (-not $npm) {
    $found = Get-Command npm -ErrorAction SilentlyContinue
    if ($found) { $npm = $found.Source }
}
if (-not $npm) {
    Write-Host "ERROR: Could not find npm/Node.js. Install Node from https://nodejs.org and retry." -ForegroundColor Red
    Read-Host "Press Enter to close"
    exit 1
}
$nodeDir = Split-Path $npm

# --- first run only: create the SQLite database and seed demo data ---
if (-not (Test-Path (Join-Path $root "backend\db.sqlite3"))) {
    Write-Host "First run: creating the database and seeding demo data..." -ForegroundColor Cyan
    Push-Location (Join-Path $root "backend")
    & $python manage.py migrate
    & $python manage.py seed_data
    Pop-Location
}

Write-Host "Starting IVM (SQLite)..." -ForegroundColor Cyan
Write-Host "  Backend : http://127.0.0.1:8000   (API + /api/docs/)"
Write-Host "  Website : http://localhost:5173"
Write-Host ""

# --- Backend (Django dev server, SQLite local profile) ---
if (Test-Port 8000) {
    Write-Host "Backend already running on :8000 - skipping." -ForegroundColor Yellow
} else {
    $backend = "`$host.UI.RawUI.WindowTitle='IVM Backend'; Set-Location '$root\backend'; `$env:DJANGO_SETTINGS_MODULE='config.settings.local'; & '$python' manage.py runserver 127.0.0.1:8000"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $backend
}

# --- Frontend (Vite dev server) ---
if (Test-Port 5173) {
    Write-Host "Frontend already running on :5173 - skipping." -ForegroundColor Yellow
} else {
    $frontend = "`$host.UI.RawUI.WindowTitle='IVM Frontend'; `$env:Path='$nodeDir;'+`$env:Path; Set-Location '$root\frontend'; & '$npm' run dev"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontend
}

# give the dev servers a few seconds, then open the website
Start-Sleep -Seconds 6
Start-Process "http://localhost:5173"

Write-Host "============================================================" -ForegroundColor Green
Write-Host " IVM is starting in two new windows (Backend + Frontend)."   -ForegroundColor Green
Write-Host " Database: SQLite (backend\db.sqlite3)"
Write-Host " Website : http://localhost:5173"
Write-Host " Login   : admin / admin123    (also manager/manager123, staff/staff123)"
Write-Host " To stop : close those two windows."
Write-Host "============================================================" -ForegroundColor Green
