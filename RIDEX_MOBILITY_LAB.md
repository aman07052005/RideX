# RideX Mobility Lab — combined map and backend demo upgrade

The public portfolio sandbox uses React, Leaflet, OpenStreetMap, Express and optional public OSRM demo routing. No Google key, payments, real GPS, or actual dispatch. The legacy authenticated ride APIs remain separate and are disabled by `DEMO_ONLY=true`.

## First install and local development

From the repository root in PowerShell:

```powershell
cd frontend
npm install --save-exact leaflet@1.9.4
cd ../Backend
npm ci
$env:DEMO_ONLY = 'true'
npm start
```

The backend listens on port 3000 by default. If an old demo container is using it, stop that container first. In a separate terminal at the root:

```powershell
cd frontend
$env:VITE_PUBLIC_DEMO = 'true'
npm run dev
```

Vite proxies `/api/demo` to port 3000. The map has real OSM tiles, pan/zoom and two markers. The dashed preview is straight-line, not a real road route. Fares without routing use a Haversine distance × 1.35 estimate and modeled time. Six metro areas are supported: Delhi, Mumbai, Bengaluru, Hyderabad, Chennai and Kolkata, with 32 predefined public landmarks. Intercity routes are rejected. Trip history can be filtered by city and driver insights include city-wise activity. No location permission is requested. Internet is required for map tiles. Follow the [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/) and keep attribution visible.

## Optional free road routing

No API key is necessary. For light, non-commercial demo use only; see https://routing.openstreetmap.de/about.html. In `Backend/.env` (ignored by Git), optionally configure:

```dotenv
DEMO_ONLY=true
OSRM_ENABLED=true
```

Restart the backend. Click **Calculate road route** for a road polyline, distance and modeled duration. The backend uses the OSRM public demo endpoint with a per-process minimum 1.1-second interval, one in-flight request, a daily cap of 100 upstream attempts and a one-hour cache for this fixed set of public landmark pairs. Restarting resets limits. Only run one instance against the demo endpoint and disable routing if usage grows. Requests send the selected public landmark coordinates to the routing provider. No live traffic data. Route failures fall back to explicitly labeled estimates. Animation is a simulation, not GPS tracking. No external address search is included.

## Demo booking API and storage

`/api/demo/state`, `/route`, `/book`, `/action`, `/rate` use an opaque HttpOnly same-site cookie and a bounded in-memory session store. Each session is isolated, with up to 50 completed/cancelled rides, a two-hour inactivity limit, and 60 requests/minute. Server computes fare from supported landmarks, vehicle and party; rejects duplicate active rides and stale transitions. History is lost on server restart or session expiration. This is not a substitute for a persistent MongoDB database or real rider/driver login. The legacy MongoDB and Socket.IO paths are not integrated into this workspace.

## Tests and Docker

From the root:

```powershell
node --test frontend/tests/*.test.mjs Backend/tests/*.test.js
cd frontend
npm run build
cd ..
docker build -t ridex-v3 .
docker run -d --name ridex-v3 -p 3001:3000 ridex-v3
```

If PowerShell/Node does not expand wildcard test paths, use `node --test frontend/tests/demo.test.mjs frontend/tests/planner.test.mjs Backend/tests/demo-session.test.js` instead. For optional OSRM configuration in Docker, pass an existing ignored env file (`--env-file Backend/.env`) before the image name, containing only the demo configuration. Use `DEMO_SECURE_COOKIE=true` for deployed HTTPS; keep false on localhost HTTP. Open `http://localhost:3001` and `/health`. Check `/api/demo/state` for `routingProvider: "osrm"` and `routingEnabled: true`. A missing provider field usually means an older server is running. Test both disabled and enabled routing scenarios, different passengers, duplicate requests, booking lifecycle, reload, ratings, receipts, and browser session isolation. No route provider key was used in the automated tests; they mock the response.

## Interview topics

- Leaflet renders real tiles, markers and polylines; OSRM computes road routes.
- RideMatch filters and sorts by seats and price. SplitTogether distributes integer remainders.
- Express computes authoritative demo fares and transitions; session cookie associates requests without exposing another visitor's history.
- A timer drives simulated lifecycle changes. The app does not track actual drivers.
- Docker builds the frontend and runs Express serving the frontend and API together.
