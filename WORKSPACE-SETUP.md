# RideX connected workspace (optional test mode)

The original six-city public sandbox remains available at `/`. The `/workspace` mode uses persistent MongoDB accounts and rides, authenticated role-based REST APIs and Socket.IO notifications. No real drivers, GPS, payment or passenger transport is provided. It uses the same curated landmarks. Road fares can use OSRM; the workspace map shows a straight-line preview, while the public sandbox displays road geometry. Admin is read-only. Tokens are in browser memory and sign-in is required after refresh. Test accounts are not email-verified; do not open registration to the public before reviewing abuse protections and production dependencies.

## Local Docker test

Use a private Docker network and dedicated database. No MongoDB port is published to the host.

```powershell
docker network create ridex-net
docker volume create ridex-workspace-data
docker run -d --name ridex-mongo --network ridex-net -v ridex-workspace-data:/data/db mongo:7
```

Create `Backend/.env.workspace` (ignored by Git) and fill in placeholders with random secrets. Use a fictional admin email and a strong password. Do not share the file.

```dotenv
DEMO_ONLY=true
OSRM_ENABLED=true
WORKSPACE_ENABLED=true
WORKSPACE_SIGNUP=true
DB_CONNECT=mongodb://ridex-mongo:27017/ridex_workspace_test
WORKSPACE_JWT_SECRET=REPLACE_WITH_RANDOM_32_PLUS_CHARACTER_SECRET
WORKSPACE_ADMIN_EMAIL=admin@example.test
WORKSPACE_ADMIN_PASSWORD=REPLACE_WITH_STRONG_PASSWORD
WORKSPACE_ORIGIN=http://localhost:3004
```

The local database has no published port and uses a dedicated network; use authenticated MongoDB with TLS for a hosted database. Admin is provisioned only if missing: changing the seed password after initial creation does not reset it. Do not reuse real account passwords. For cloud use, keep registration disabled unless you explicitly implement and review abuse protections; set exact HTTPS origin, secure demo cookies, and audit dependency vulnerabilities.

```powershell
docker build -t ridex-v5 .
docker run -d --name ridex-v5 --network ridex-net -p 127.0.0.1:3004:3000 --env-file Backend/.env.workspace ridex-v5
docker logs ridex-v5
```

Open http://localhost:3004/workspace. The local smoke test creates fictional rider/driver accounts and one completed test ride:

```powershell
node frontend/tests/workspace-smoke.mjs
```

Sign into the admin account separately to check summary counts. Two separate browser windows can sign into rider and driver accounts in the same city; request a ride, accept it, advance status, rate the completed trip. Restart the app container and sign in to check stored history; the MongoDB volume persists independently. Default demo-only mode does not require MongoDB and remains separate from the workspace.

## Unified navigation

The shared RideX sidebar switches between Explore demo (`/demo` or `/`) and Connected workspace (`/workspace`) without a full page reload. The public demo's journey planner, journal and insights appear as contextual navigation. Both visited views remain mounted for the lifetime of the page; an authenticated user's in-memory session and demo selections survive a mode switch. Refreshing the browser still requires a fresh sign-in; sign-out remains explicit. Demo rides and account rides remain separate, and switching modes does not grant any account role. Use separate browser tabs for simultaneous rider and driver test accounts. Verify the sidebar, back/forward navigation, login preservation, map sizing after return, and mobile navigation locally.
