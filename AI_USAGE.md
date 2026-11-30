# AI Usage

This project was built with substantial AI assistance, in line with the brief's
unrestricted AI policy. This file summarises the actual workflow and how
outputs were verified.

## Tools used

- **Coding agent** (OpenCode harness, DeepSeek V4 Pro model): scaffolding,
  backend API, frontend, tests, and documentation.
- **Reviewer agent**: a second pass focused on UI polish (icon system,
  enterprise dashboard, theming, dialogs), accessibility, and code review.
- Standard tooling: `tsc`, `vite build`, `oxlint`, Django `manage.py check` /
  `manage.py test` / the Django test client, and Playwright.

## Tasks supported

- Backend: Django project/app, models, serializers, views, permissions, JWT
  auth (access + rotating refresh cookie), seed command, health check.
- Frontend: React app, routing, auth context, map, dialogs, dashboard, users,
  theming, and the icon system.
- Tests: Django regression tests and the Playwright end-to-end suite.
- Documentation: README, DESIGN, and this file.

## How outputs were checked

- **Type checks and builds**: `npx tsc -b` and `npm run build` ran green
  throughout; `npm run lint` (oxlint) had only non-blocking warnings.
- **Backend**: `manage.py check` and targeted tests via the Django test client
  (auth flow, token replay rejection, RBAC, filters, user management).
- **End-to-end**: a Playwright suite (`npm test`, Chromium) covering login,
  RBAC, load/unload, dashboard, and shuttle — 8/8 passing.
- **Manual browser verification**: the reviewer exercised all three roles and
  all three themes in a real browser and reported no page errors.

## Concrete corrections made during review

- **Blank map on first render**: the grid grouped cells into rows and keyed
  each row by `row[0].row`, which threw when a row was empty on the first
  render. Fixed by keying rows on the row number directly.
- **Refresh replay returned 500**: a blacklisted refresh token raised an
  uncaught `TokenError`. Fixed by catching it and returning 401.
- **Strict-mode locator failure** in a dashboard test (three elements matched).
  Fixed by scoping the assertion to the "Current occupancy" region.
- **Map polling** was briefly set to 30s; reverted to 5s to meet the brief's
  cross-session freshness requirement.

## Remaining uncertainty / limitations

- **i18n is not implemented** (English only).
- **Hosted deployment** (HTTPS UI/API URLs) is not yet set up.
- The shuttle is delivered as a dialog rather than a page (documented in
  DESIGN.md §9) — a deliberate UX choice to revisit.
- Some oxlint `react(set-state-in-effect)` and `only-export-components`
  warnings remain; they are non-blocking and behaviourally correct.
