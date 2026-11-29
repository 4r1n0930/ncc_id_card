# NCC ID Card Backend

Express + MongoDB Atlas API for the NCC ID card system. This folder is standalone and can be deployed by itself.

## Setup

```bash
npm install
cp .env.example .env
```

Configure `.env`:

```bash
NODE_ENV=production
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/?retryWrites=true&w=majority&appName=<cluster-name>
QR_SECRET_KEY=replace-with-a-long-random-secret
API_TOKEN=replace-with-a-long-random-token
MONGODB_DB=ncc_cadets
PORT=8787
HOST=0.0.0.0
CLIENT_ORIGIN=https://your-frontend.example.com
```

`API_TOKEN` is required by every admin route and is sent by the frontend as `x-api-token`. Keep it in sync with `VITE_API_TOKEN` in the frontend. Note that a static `VITE_*` value is visible in the browser bundle, so real secrecy requires serving the admin UI behind platform authentication or a VPN.

Keep `QR_SECRET_KEY` stable; changing it invalidates every QR already issued. `MONGODB_URI`, `QR_SECRET_KEY`, and `API_TOKEN` are server-side only.

`CLIENT_ORIGIN` accepts a comma-separated list and must list explicit origins; `*` is rejected. `HOST=0.0.0.0` is required by most cloud/container hosts. PaaS platforms normally inject `PORT`; the app validates it and falls back to `8787` when unset.

## Health checks

- `GET|HEAD /` — returns 200 for platforms whose default probe checks the root path.
- `GET /health` — liveness alias, always returns 200 while the process is up.
- `GET /api/health` — liveness, always returns 200 while the process is up. Configure this as the PaaS health check when the platform allows a custom path.
- `GET /api/ready` — readiness, pings MongoDB and returns 503 when the database is unreachable.
- `GET /api/access/:code` — public QR lookup; all other `/api` routes require `x-api-token`.

## Commands

```bash
npm run dev
npm run lint
npm run typecheck
npm run build
npm run start
npm run start:dev
```

- `npm run build` compiles TypeScript into `dist/`.
- `npm run start` runs the compiled `dist/index.js`; run `npm run build` first.
- `npm run start:dev` runs TypeScript directly without building.

Requires Node.js 20.19.0 or newer. `typescript` and `@types/*` are listed in `dependencies` (not `devDependencies`) so `npm ci && npm run build` still works when the platform installs with `NODE_ENV=production` and omits dev dependencies.

## Deploying to a PaaS

Build from this folder:

```bash
npm ci
npm run build
```

Start command:

```bash
npm run start
```

Set the environment variables above in the platform dashboard (do not commit `.env`). Use the platform's injected `PORT`, `HOST=0.0.0.0`, and the public frontend URL in `CLIENT_ORIGIN`.

`shared/cadet.ts` is a local copy of the cadet types and validation used by the API.
