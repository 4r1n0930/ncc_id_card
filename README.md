# NCC ID Card

`frontend/` and `backend/` are standalone projects so they can be published separately. Each has its own `package.json`, `package-lock.json`, `.env`, `.env.example`, `.gitignore`, `.oxlintrc.json`, and README.

## Structure

```text
frontend/   React + Vite app, including its own copy of shared cadet types
backend/    Express + MongoDB Atlas API, including its own copy of shared cadet types
samples/    CSV import template
reference/  Design reference
```

The cadet type/validation module is intentionally duplicated at `frontend/src/shared/cadet.ts` and `backend/shared/cadet.ts`. Keep both copies in sync when changing the data contract.

## Setup

```bash
npm install
cd frontend && npm install
cd ../backend && npm install
```

Copy the env templates inside each package:

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

See `frontend/README.md` and `backend/README.md` for the variables.

## Build commands

```bash
npm run build            # frontend + backend
npm run build:frontend   # frontend/dist
npm run build:backend    # backend/dist
npm run build:all        # alias for both
```

Inside each package:

```bash
cd frontend && npm run build
cd ../backend && npm run build
```

## Root convenience scripts

```bash
npm run dev          # frontend + API
npm run dev:frontend # frontend only
npm run dev:server   # API only
npm run lint
npm run typecheck
npm run start        # compiled backend
```

## Deployment

- Frontend: deploy the `frontend/` folder; build with `npm run build`, output `frontend/dist`.
- Backend: deploy the `backend/` folder; build with `npm ci && npm run build`, start with `npm run start`, output `backend/dist`. Requires Node.js >= 20.19.0. Build tooling is in `dependencies` so production-only installs can still compile.
- On a PaaS, set `HOST=0.0.0.0`, use the platform-injected `PORT`, and configure `GET /api/health` as the health check; `/` and `/health` also return 200 for default probes.
- The backend requires `API_TOKEN` on admin routes; set the same value as `VITE_API_TOKEN` in the frontend (bundled, so visible to browser users).
- For separate hosts, set `VITE_API_URL=https://<api-host>/api` on the frontend and `CLIENT_ORIGIN=https://<frontend-host>` on the API.
- Render free services sleep after inactivity. Add an UptimeRobot HTTP(S) monitor for `https://<api-host>/api/health` every 5 minutes (expect 200) to keep the API warm. The frontend also retries idempotent GETs on network errors and 502/503/504 responses.
- Camera QR scanning requires HTTPS or localhost.

## CSV import

The **Import Cadets from CSV** panel seeds MongoDB through the API.

- Required columns: `unit, purpose_of_issue, rank, blood_group, name, regimental_number, valid_from, valid_till, father_guardian_name, date_of_birth, contact_no, emergency_contact, residential_address`
- Optional column: `photo_name`
- Dates accept `YYYY-MM-DD` or `MM/DD/YYYY`.
- Duplicate regimental numbers are skipped case-insensitively.
