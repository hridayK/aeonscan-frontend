# Warehouse Management System — Design and Specification

This is the primary design document for the AeonScan Warehouse Management
System (WMS). The API repository keeps a backend-specific README; this file
describes the full system.

## 1. Overview

The warehouse is a 5×5 grid. Columns are A–E and rows are 1–5. **A1 is the
transfer point** where pallets enter and leave. The other **24 cells are
storage locations**; each holds one pallet. A shuttle moves pallets between A1
and storage. Operations complete immediately — there is no hardware or
movement animation.

Three roles:

- **Admin** — every feature, plus user administration.
- **Auditor** — read-only: map, shuttle, and the dashboard.
- **Technician** — load and unload pallets.

## 2. Architecture

| Layer | Choice |
| --- | --- |
| Frontend | React 19 + TypeScript, Vite 8 |
| Backend | Django 6.1 + Django REST Framework |
| Auth | JWT access token + rotating refresh token (HttpOnly cookie) |
| Database | SQLite locally; a relational database when hosted |

The frontend talks to the backend over `fetch` with `credentials: "include"`.

## 3. Data model

| Table | Key fields | Notes |
| --- | --- | --- |
| User | role (ADMIN/AUDITOR/TECHNICIAN) | `AbstractUser`; `is_active=False` removes access. |
| Location | grid_id (PK), is_transfer_point, row, col | row/col are denormalised; grid_id = col + row. |
| Pallet | pallet_number (unique), barcode (unique), item_name, quantity, location, loaded_by, created_at | OneToOne → Location prevents double-booking. |
| Shuttle | id (=1), status, battery_percentage, updated_at | Single shuttle. |
| PalletEvent | action, pallet_number, location_grid_id, performed_by, timestamp | Append-only audit log (load/unload). |
| OccupancyHistory | date (PK), occupied_count, free_count | Feeds the 7-day chart. |

History:

- `PalletEvent` records every load and unload.
- `OccupancyHistory` stores one value per day: the occupied count at the last
  event of that day. The past six days use seeded sample data; **today is
  recomputed from the live pallet count** on every load/unload and dashboard
  read.
- `free_count = 24 - occupied_count` (capacity is 24 storage cells).

## 4. API contract

All routes are under `/api/` unless noted.

| Endpoint | Method | Role | Purpose |
| --- | --- | --- | --- |
| `/auth/login/` | POST | Any | username + password → access token in JSON, refresh token in an HttpOnly cookie |
| `/auth/refresh/` | POST | Any | exchange the refresh cookie for a rotated access token (old refresh is blacklisted) |
| `/auth/logout/` | POST | Any | blacklist the refresh token and clear its cookie |
| `/auth/access/` | GET | Any (auth) | live `user_id`, `username`, `role`, `is_active` |
| `/locations/` | GET | Any (auth) | 25 cells with nested pallet and reservation state |
| `/locations/{grid_id}/reserve/` | POST | Tech/Admin | hold a storage cell for a lease (60s) |
| `/locations/{grid_id}/release/` | POST | Tech/Admin | release the caller's lease |
| `/pallets/load/` | POST | Tech/Admin | create a pallet at a free cell → 201 |
| `/pallets/unload/` | POST | Tech/Admin | remove a pallet from a cell → 200 |
| `/shuttle/` | GET | Any (auth) | `id`, `status`, `battery_percentage` |
| `/stats/` | GET | Auditor/Admin | current occupied/free/capacity + 7-day history |
| `/events/` | GET | Auditor/Admin | audit trail; filters: `action`, `location` (repeatable), `search`, `user`, `date_from`, `date_to` |
| `/users/` | GET/POST | Admin | list or create users |
| `/users/{id}/` | PATCH | Admin | set role and/or reset password |
| `/users/{id}/deactivate/` | POST | Admin | toggle `is_active` (remove/restore access) |
| `/health/` | GET | none | readiness probe → 200 |

## 5. Authentication and RBAC

- Login returns a short-lived **JWT access token** in the response body and
  sets a **refresh token as an `HttpOnly`, `SameSite`, `Secure` cookie** (path
  `/api/auth/`), per the OWASP / RFC 9700 SPA pattern.
- The access token is held **in memory only** (never `localStorage`). It
  carries `user_id`, `role`, and `username`.
- Refresh **rotates** the token and **blacklists** the old one (SimpleJWT
  `token_blacklist` + `ROTATE_REFRESH_TOKENS`), so a replayed refresh token is
  rejected.
- The frontend silently refreshes on load, on a 401, and shortly before expiry.
- `GET /api/auth/access/` returns the **live** role/active state; the frontend
  polls it (every 30s and on focus) so a role change or deactivation takes
  effect without a full re-login.

Permission classes:

- `IsAdminOrTechnician` — load, unload, reserve, release.
- `IsAdminOrAuditor` — stats, events.
- `IsAdmin` — user management.
- `IsAuthenticated` — map, shuttle, `/auth/access/`.

## 6. Workflows

**Map** — fetches `/api/locations/` and polls every **5 seconds** (the brief's
freshness requirement). Cells use colour **and** text/ARIA so colour is not the
only indicator. A1 is visually distinct. Selecting an occupied cell opens a
details dialog.

**Load** — a Technician (or Admin) clicks a free cell, fills a dialog
(barcode, item, quantity, optional pallet number, destination), and submits.
The backend double-checks the cell is still free inside a transaction.

**Unload** — selecting an occupied cell opens a dialog; Unload is a two-step
confirm, and the toast offers **Undo** (re-loads the same pallet) for a short
window.

**Shuttle** — a dialog (opened from the header) shows identifier, status, and
battery. See §9 for the deviation from the brief's "page".

**Dashboard** (Auditor/Admin) — occupancy stat cards, a 7-day stacked chart,
and a filterable audit-trail table with CSV export and pagination.

## 7. Concurrency

Double-book (load):

- `transaction.atomic()` + `select_for_update()`; the `Pallet.location`
  OneToOne unique constraint is the backstop (caught as 409).
- A per-cell **reservation lease** (in-memory cache, default 60s) lets a user
  hold a cell while filling the dialog; another user's load/unload/reserve
  against a held cell returns 409.

Ghost unload:

- `filter().first()` inside a transaction; a missing pallet returns 400
  "Location is already empty".

## 8. Validation and assumptions

- `quantity` must be ≥ 1; `battery_percentage` is 0–100.
- `pallet_number` and `barcode` are unique.
- A1 is never a load destination or a storage cell.
- Unload removes the pallet from stock (it is not a soft-delete).
- Timestamps are stored in UTC.

## 9. Deviations from the brief

- **Shuttle is a dialog, not a page.** The brief (§3) says "a page". It was
  delivered as a header-opened dialog for consistency with the other modals;
  all roles can still view identifier/status/battery.
- **Pallet number is editable but auto-generated when blank.** The brief lists
  "Pallet number" as an input. We auto-generate the
  `{prefix}-{number}-{YYYY-MM-DD}` value (A-0001…Z-9999, then AA-0001…) when
  left blank, while keeping the field editable and uniqueness-enforced.

## 10. Global features

- **Theming**: light / dark / system (persisted, with a no-flash inline script).
- **Responsive**: fluid layout, mobile grid/nav/dialogs, touch targets.
- **Accessibility**: semantic landmarks, skip link, focus traps in dialogs,
  roving tabindex + `role=row`/`gridcell` on the map, `aria-disabled` for
  read-only cells, a visually-hidden table mirroring the chart, and
  non-colour indicators.
- **i18n is not implemented** (deferred; see §12).

## 11. Testing

Backend: `python manage.py test warehouse` (reservations, validation, number
generation, capacity).

Frontend: Playwright end-to-end suite — `npm test` (Chromium, JSON reporter).
It covers login success/failure, RBAC visibility per role, the load→unload
workflow, the dashboard, and the shuttle dialog. Credentials are read from
`EVAL_*` environment variables, never embedded.

## 12. Trade-offs and deferred work

- History uses a daily snapshot plus six days of seeded sample data.
- Shuttle status is read-only.
- No movement animation; no hardware.
- Grid reservations live in the local-memory cache (single process); a
  multi-worker deployment would point `CACHES` at Redis/Memcached.
- i18n is not yet implemented; text is currently English-only.
- The frontend has no dedicated "current user" profile beyond the header chip.
