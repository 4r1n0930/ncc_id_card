# NCC ID Card Frontend

React + Vite app for the NCC ID card system. This folder is standalone and can be deployed by itself.

## Setup

```bash
npm install
cp .env.example .env
```

Configure `.env`:

```bash
PORT=5173
HOST=localhost
VITE_FORM_PASSWORD=your-strong-password
VITE_API_URL=/api
VITE_API_TOKEN=replace-with-the-backend-api-token
API_PROXY_TARGET=http://127.0.0.1:8787
```

`PORT` and `HOST` bind the Vite dev/preview server; set `HOST=0.0.0.0` to expose it on the network. The API server has its own `PORT`/`HOST` in `backend/.env`.

`VITE_API_TOKEN` must match `API_TOKEN` on the backend; the frontend sends it as `x-api-token` on admin requests.

`VITE_*` variables are embedded in the client bundle, so `VITE_API_TOKEN` is visible to browser users. `VITE_FORM_PASSWORD` is a UI gate only, not server-side authentication.

For separate production hosting, set `VITE_API_URL=https://<api-host>/api` before building. `VITE_*` values are baked at build time, so Vercel/Netlify must set them before the production build and rebuild after any change.

Clean SPA URLs (`/admin`, `/scan`, `/scan/result/<code>`) need a fallback to `/index.html`. Netlify uses `public/_redirects`, Vercel uses `vercel.json`, and Render Static Sites need a rewrite from `/*` to `/index.html` with HTTP 200.

The scanned result route displays `public/ncc-id-card.html` in an iframe and injects the cadet record from MongoDB. Admin form photos are uploaded through the backend to Cloudinary; CSV imports can include `photo_url` and `photo_public_id`, while `photo_name` remains a legacy label.

On Render free tier, the API can take ~15-20s to wake after inactivity. Add an UptimeRobot HTTP(S) monitor for `https://<api-host>/api/health` every 5 minutes (expect 200). The frontend retries GET requests on network failures and 502/503/504 responses; writes are never retried automatically.

## Commands

```bash
npm run dev
npm run lint
npm run typecheck
npm run build
```

`npm run build` outputs `dist/`. Camera QR scanning requires HTTPS or localhost. `typescript`, `vite`, and `@types/*` are listed in `dependencies` so builds also work when the platform omits dev dependencies.

`src/shared/cadet.ts` is a local copy of the cadet types and validation used by the frontend.
