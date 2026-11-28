# NCC ID Card Backend

Express + MongoDB Atlas API for the NCC ID card system. This folder is standalone and can be deployed by itself.

## Setup

```bash
npm install
cp .env.example .env
```

Configure `.env`:

```bash
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/?retryWrites=true&w=majority&appName=<cluster-name>
QR_SECRET_KEY=replace-with-a-long-random-secret
MONGODB_DB=ncc_cadets
PORT=8787
HOST=127.0.0.1
CLIENT_ORIGIN=http://localhost:5173
```

Keep `QR_SECRET_KEY` stable; changing it invalidates every QR already issued. Use `HOST=0.0.0.0` on most cloud hosts.

`MONGODB_URI` and `QR_SECRET_KEY` are server-side only. Health check: `/api/health`.

## Commands

```bash
npm run dev
npm run lint
npm run typecheck
npm run build
npm run start
```

- `npm run build` compiles TypeScript into `dist/`.
- `npm run start` runs the compiled `dist/index.js`; run `npm run build` first.
- `npm run start:dev` runs TypeScript directly without building.

`shared/cadet.ts` is a local copy of the cadet types and validation used by the API.
