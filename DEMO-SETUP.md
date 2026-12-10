# RideX — first enhancement / portfolio sandbox

The public build is deliberately a **simulation**, with no login, live rider/captain endpoints, database, Google Maps calls or WebSocket connection. It does not request geolocation or process payments. Demo records stay in the current browser (up to 50 rides). The map is an SVG of a fictional city; distances and times are illustrative. Original MERN routes remain available for private development, but are not hardened for public use. Do not switch `DEMO_ONLY` off on public hosting yet.

## Local preview

From the repository root in PowerShell:

```powershell
cd frontend
npm ci
node --test tests/demo.test.mjs
$env:VITE_PUBLIC_DEMO = 'true'
npm run dev
```

Open the URL printed by Vite (normally http://localhost:5173). Try booking a ride, cancelling another ride, changing vehicle type, rating a completed ride, viewing the driver dashboard and printing a demo receipt. Stop with Ctrl+C.

## Container smoke test (after local preview)

From repository root, with Docker Desktop running:

```powershell
docker build -t ridex-demo .
docker run --rm -p 3000:3000 --name ridex-demo ridex-demo
```

Open http://localhost:3000 and http://localhost:3000/health. Verify `/users/profile` returns 404. The Docker image uses the demo-only frontend build and disables original backend endpoints by default. No credentials required.

## Engineering scope

This phase fixes the Linux filename mismatch, adds conditional MongoDB status updates (pending -> accepted -> ongoing -> completed), limits the OTP returned to drivers, and introduces an independent browser-only demo. It is not yet a verified production-ready MERN ride booking system. Existing live Socket.IO authentication, Google Maps integration, user/driver authorization, and backend integration tests still need work before public live mode. The demo dashboard is derived from browser-local trips, not real fleet analytics. The actual application build, Docker build and browser behavior should be checked locally before cloud deployment.

> Updated setup: see [RIDEX_MOBILITY_LAB.md](RIDEX_MOBILITY_LAB.md) for the Leaflet + server-backed sandbox. The earlier browser-only steps below describe Phase 1.
