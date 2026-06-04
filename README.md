# IVM — Inventory Management System

A production-ready, enterprise-style **Inventory Management System** for a DeoDap-like
company. Built to run independently today and to expose clean REST APIs so an
e-commerce storefront can integrate with it later.

**Stack:** Python 3.12 · Django 5 · Django REST Framework · PostgreSQL · React 18 ·
Vite · Tailwind CSS · React Query · JWT auth · Docker.

---

## ✨ Features

| Area | What you get |
| --- | --- |
| **Auth** | JWT login/logout/refresh, 3 roles (Super Admin, Inventory Manager, Warehouse Staff), role-based permissions |
| **Products** | SKU, category, brand, pricing, barcode, status, low-stock threshold — full CRUD + search/filter |
| **Warehouses** | Multiple storage locations with auto-generated codes |
| **Inventory** | Warehouse-specific **Current / Reserved / Damaged / Available** stock |
| **Operations** | Stock In, Stock Out, Reserve, Release, Transfer, Mark Damaged, Adjust |
| **Movements** | Immutable audit trail for every stock change, filterable by type/date/product/warehouse |
| **Alerts** | Automatic low-stock alerts, auto-resolved when restocked |
| **Dashboard** | KPI cards + charts (movement trends, top products, warehouse distribution, low-stock) |

### Core inventory rule

```
Available Stock = Current Stock − Reserved Stock − Damaged Stock   (never < 0)
```

Business rules enforced in the service layer:
- Available stock can never be negative.
- Reserved stock cannot exceed available stock.
- Damaged stock reduces available stock.
- **Every** stock change writes a `StockMovement` record.
- Every low-stock item generates an alert (resolved on restock).
- Inventory is always warehouse-specific.

---

## 🧱 Architecture

Business logic lives in **service classes**, never in views.

```
backend/
├── config/                # settings (base/dev/prod/local/test), urls, wsgi/asgi
└── apps/
    ├── common/            # UUID + timestamp + soft-delete base model, pagination, seed cmd
    ├── accounts/          # custom User, roles, JWT, permissions
    ├── products/          # Category, Brand, Product
    ├── warehouses/        # Warehouse
    ├── inventory/         # Inventory, StockMovement, InventoryService  ← core logic
    ├── alerts/            # LowStockAlert + AlertService
    └── dashboard/         # DashboardService (read-only analytics)

frontend/
└── src/
    ├── api/               # axios client (token refresh) + React Query hooks
    ├── auth/ theme/       # context providers
    ├── components/        # layout (sidebar/topbar) + reusable UI (table, modal, ...)
    └── pages/             # Login, Dashboard, Products, Warehouses, Inventory, Movements, Alerts, Profile
```

`InventoryService` (`apps/inventory/services.py`) exposes:
`stock_in`, `stock_out`, `reserve_stock`, `release_stock`, `mark_damaged`,
`adjust`, `transfer_stock` — each runs in a DB transaction with row-level
locking, validates the rules, records a movement, and re-syncs alerts.

---

## 🚀 Quick start with Docker (recommended)

Requires Docker + Docker Compose.

```bash
cp .env.example .env          # optional: tweak secrets
docker compose up --build
```

This starts:
- **db** — PostgreSQL 16
- **backend** — Django + Gunicorn on `:8000` (auto-migrates; seeds demo data on first run)
- **frontend** — React build served by nginx on **http://localhost:8080**

Open **http://localhost:8080** and log in with a demo account below.

> The backend container auto-runs migrations and (when `SEED_ON_START=true`)
> the demo seed on startup.

---

## 🛠️ Local development (without Docker)

### Backend

**Default database is SQLite** — `manage.py` defaults to `config.settings.local`,
a file-based SQLite database (`backend/db.sqlite3`). SQLite is built into Python,
so there is **nothing extra to install** and the commands below "just work":

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt          # SQLite needs no DB driver

python manage.py migrate                  # creates backend/db.sqlite3
python manage.py seed_data                # demo users, products, warehouses, stock
python manage.py runserver                # http://localhost:8000
```

API docs (Swagger UI): **http://localhost:8000/api/docs/** · admin: **/admin/**
(log in with `admin / admin123`). Your data lives in the single file
`backend/db.sqlite3` — back it up by copying that file.

#### Switching to PostgreSQL

PostgreSQL is fully supported for `dev`/`prod`/Docker — just point Django at the
Postgres profile via the settings module:

```bash
# Windows PowerShell:
$env:DJANGO_SETTINGS_MODULE = "config.settings.dev"
# macOS/Linux:
export DJANGO_SETTINGS_MODULE=config.settings.dev

# configure backend/.env with POSTGRES_* values, then:
python manage.py migrate
```

Docker already uses PostgreSQL (`config.settings.prod`). To move existing SQLite
data over, use `manage.py dumpdata` then `loaddata` against the Postgres profile.
(For one-off checks/tests against in-memory SQLite, use `config.settings.test`.)

### Frontend

```bash
cd frontend
npm install
npm run dev                       # http://localhost:5173 (proxies /api -> :8000)
```

---

## 👤 Demo accounts (after `seed_data`)

| Username | Password | Role |
| --- | --- | --- |
| `admin` | `admin123` | Super Admin |
| `manager` | `manager123` | Inventory Manager |
| `staff` | `staff123` | Warehouse Staff (read-only on stock) |

---

## 🔌 Key API endpoints

Base URL: `/api`

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/login/` | Obtain JWT (returns access, refresh, user) |
| POST | `/auth/refresh/` | Refresh access token |
| POST | `/auth/logout/` | Logout |
| GET | `/auth/me/` | Current user |
| GET/POST | `/products/` | List / create products |
| GET/POST | `/warehouses/` | List / create warehouses |
| GET | `/inventory/` | Warehouse-wise stock |
| POST | `/inventory/stock-in/` | Add stock |
| POST | `/inventory/stock-out/` | Remove stock |
| POST | `/inventory/reserve/` · `/release/` | Reserve / release |
| POST | `/inventory/damaged/` | Mark damaged |
| POST | `/inventory/adjust/` | Absolute adjustment |
| POST | `/inventory/transfer/` | Transfer between warehouses |
| GET | `/movements/` | Stock movement audit trail |
| GET | `/alerts/` | Low-stock alerts |
| GET | `/dashboard/` | KPI cards + chart datasets |

All list endpoints support `?search=`, `?ordering=`, field filters, and
`?page=`/`?page_size=` pagination.

---

## ✅ Tests

```bash
cd backend
DJANGO_SETTINGS_MODULE=config.settings.test python manage.py test apps
```

Covers the inventory business rules (available-stock formula, reserve/stock-out
guards, transfers, alert lifecycle), the REST API flow (auth, role permissions,
error handling, dashboard aggregation), and the seed command. **16 tests.**

---

## 🔐 Notes for production

- Set a strong `SECRET_KEY`, `DEBUG=False`, and real `ALLOWED_HOSTS` / `CORS_ALLOWED_ORIGINS`.
- Use `config.settings.prod` (the Docker image already does).
- Put the stack behind HTTPS; the prod settings enable secure cookies and proxy SSL headers.
- Static files are served via WhiteNoise; collectstatic runs in the entrypoint.
```
