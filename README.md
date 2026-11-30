# AeonScan — Warehouse Management System

A full-stack warehouse management application: a **React + TypeScript** frontend
and a **Django REST Framework** API for a 5×5 warehouse grid with pallet
loading/unloading, role-based access, and an auditor dashboard.

## Repositories

| Part | URL |
| --- | --- |
| UI (this repo) | `https://github.com/<org>/aeonscan-frontend` |
| API | `https://github.com/<org>/aeonscan-api` |

> Replace `<org>` with the actual public GitHub owner at submission time.

## Runtimes

- Node.js **22** (Vite 8; 20.19+ or 22.12+ also works)
- Python **3.14** (see the API README)

## Setup

### Frontend

```bash
npm install
npm start        # dev server (honours HOST and PORT)
```

The UI reads `VITE_API_BASE_URL` (default `http://localhost:8000`) to reach the
API.

### Backend

The API is a separate repository. Clone it and follow its README, then:

```bash
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Backend API base URL for the UI |
| `UI_BASE_URL` / `BASE_URL` | UI test target used by Playwright |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | JSON reporter output path |
| `HOST` / `PORT` | Dev server host/port |
| `EVAL_ADMIN_USERNAME` / `EVAL_ADMIN_PASSWORD` | Admin demo account (tests read these) |
| `EVAL_AUDITOR_USERNAME` / `EVAL_AUDITOR_PASSWORD` | Auditor demo account |
| `EVAL_TECHNICIAN_USERNAME` / `EVAL_TECHNICIAN_PASSWORD` | Technician demo account |

## Tests

```bash
npm test          # Playwright end-to-end suite (Chromium)
```

Result of the latest run: **8 passed** — login (success/failure), role-based
navigation visibility, the load→unload workflow, the auditor dashboard, and the
shuttle dialog. A JSON report is written to `PLAYWRIGHT_JSON_OUTPUT_FILE`
(default `playwright-results.json`).

The suite reads demo credentials from `EVAL_*` and targets `UI_BASE_URL`; it
does **not** embed credentials or start its own servers.

## Demo accounts

| Username | Role |
| --- | --- |
| `demo_admin` | Admin |
| `demo_auditor` | Auditor |
| `demo_technician` | Technician |

Passwords are supplied separately (they are never committed).

## Documentation

- [DESIGN.md](./DESIGN.md) — architecture, API, workflows, decisions, and
  trade-offs.
- [AI_USAGE.md](./AI_USAGE.md) — the AI workflow and how it was verified.

## Known limitations

- Internationalisation is not implemented (English only).
- Hosted HTTPS deployment is not yet configured.
- Grid reservations use an in-memory cache (single process).
