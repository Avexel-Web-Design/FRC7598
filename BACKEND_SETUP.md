# Backend and Login Setup (Cloudflare Worker + D1 + Hono)

This project includes a serverless backend for authentication (full name + password) using a Cloudflare Worker, Hono, and a Cloudflare D1 database. The API code lives in `worker/` (entrypoint `worker/index.ts`, Hono app in `worker/api/app.ts`) and is configured by `cloudflare.config.ts`.

What you get
- API routes:
  - POST /api/auth/register { fullName, password, is_admin? }
  - POST /api/auth/login { fullName, password }
  - GET  /api/health
  - plus chat, admin, calendar, tasks, profile, devices, uploads, and push routes under /api
- Frontend login page at /login and a simple session stored in localStorage.

Prerequisites
- Cloudflare account
- cf CLI: `npm install --global cf`, then `cf auth login` (or `cf auth create <profile>`)
- Node 18+

One-time Cloudflare setup
1) The D1 database `frc7598` already exists and is bound in `cloudflare.config.ts` (binding name: DB).
2) Set the JWT secret as a Worker secret (use the same value previously configured on the retired Pages project so existing tokens stay valid):
   `echo "$JWT_SECRET" | cf workers secrets update JWT_SECRET --worker frc7598 --type secret_text`
   Or set it in Dashboard > Workers & Settings > Variables for the `frc7598` Worker.
3) Apply SQL migrations to the D1 database:
   - Remote: `npx cf d1 migrations apply cbfe2e3f-d4e9-4bc0-800b-2fc169ef044a` (applies ./migrations by default)
   - Local: `npm run migrate:local`

Local development (Worker + Vite frontend in parallel)
1) Copy `.dev.vars.example` to `.dev.vars` and set a local JWT_SECRET.
2) Start the Worker dev server: `npm run dev:worker` (serves the API on http://127.0.0.1:8787)
3) In a second terminal, start the frontend: `npm run dev` (Vite proxies /api to the Worker)
4) Test http://127.0.0.1:8787/api/health

Deploying
- API (Worker): `npm run deploy:worker`
- Frontend: `npm run deploy` (GitHub Pages). The frontend calls the API at the relative path `/api` (see `src/utils/api.js` and `src/utils/frcApiClient.js`), so in production API_BASE must point at the deployed Worker origin — update those files (or consolidate them behind `import.meta.env.VITE_API_URL`) and redeploy the frontend. CORS is currently open (`*`) in `worker/api/middleware.ts`.

Creating users
- Register a new user (non-admin):
  POST /api/auth/register { fullName, password }
- To create an admin user, call the same endpoint with is_admin: true from an account that is already admin (include its Bearer token).
- Passwords are hashed with SHA-256 (no salt) suitable for simple internal usage. For production, consider upgrading to a stronger KDF.

Seeding a user quickly
Run this SQL in D1 (Dashboard > D1 > Console or via cf):
  INSERT INTO users (full_name, password_hash, is_admin) VALUES (
    'Jane Doe',
    '8d969eef6ecad3c29a3a629280e686cff8fabd... (sha256 of "123456")',
    0
  );
Note: Compute SHA-256 of your password and paste it into password_hash, or just use /api/auth/register.

Troubleshooting
- 401 Invalid credentials: verify user exists and password is correct
- 500 on auth endpoints: ensure the DB binding exists and the JWT_SECRET Worker secret is set
- /api/health returns env: "worker" once the Worker is deployed

Additional (Mobile App Support)

Database
- Run migrations in `migrations/` sequentially against your D1 database.
- `device_tokens` table stores push tokens (user_id, token PK, platform, updated_at).

API endpoints
- POST `/api/devices` — Register/update a device token. Body: `{ user_id, token, platform? }`.
- DELETE `/api/devices` — Remove a device token. Body: `{ token }`.
- POST `/api/uploads/image` — Temporary stub that echoes a data URL back for base64 images. Replace with Cloudflare R2 in production (the endpoint already stores to R2 when an `R2_BUCKET` binding is present).

Push notifications (outline)
- Create a Firebase project and Android app (package id), add FCM.
- Store a service-account credential securely (Cloudflare secret). Use a Worker utility to call FCM HTTP v1 API and send to tokens from `device_tokens`.
