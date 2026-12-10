<div align="center">

# RideX · Urban Mobility Lab

**Plan smarter. Share the fare. Explore the city.**

A multi-city mobility simulation platform with interactive maps, smart ride recommendations, persistent accounts and real-time rider–driver workflows.

[**Explore live demo**](https://ridex-mobility.onrender.com/demo) · [Connected workspace](https://ridex-mobility.onrender.com/workspace) · [Local setup](#run-locally) · [Testing](#testing)

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Realtime-252A34?style=flat-square&logo=socketdotio)
![Leaflet](https://img.shields.io/badge/Leaflet-Maps-199900?style=flat-square&logo=leaflet&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=flat-square&logo=docker&logoColor=white)

</div>

![RideX journey planner with vehicle recommendations, city selection and interactive map](docs/screenshots/journey-planner.webp)

> **Try it without an account.** Open the public demo, choose a city and two landmarks, calculate a road route if available, compare vehicles and complete a simulated journey. The free Render service may take 50 seconds or more to wake up after inactivity.
>
> RideX is an educational portfolio project. It does not provide real transport, payment processing, live GPS tracking or live traffic data.

## At a glance

| 6 metro cities | 32 curated landmarks | 27 unit tests | 2 experiences |
| :---: | :---: | :---: | :---: |
| Delhi to Kolkata | Real geographic coordinates | Passed locally | Public demo & connected workspace |

## What makes RideX different?

| Feature | What it does |
| --- | --- |
| **RouteLens** | Interactive Leaflet maps with OpenStreetMap tiles, pickup and destination markers, and optional OSRM road routing. |
| **RideMatch** | Filters vehicles by passenger capacity and ranks available choices by budget or comfort preference. |
| **SplitTogether** | Calculates an exact per-person fare split, including integer rounding remainders. |
| **Multi-city explorer** | Switches among Delhi, Mumbai, Bengaluru, Hyderabad, Chennai and Kolkata with city-specific landmarks. |
| **Trip journal** | Displays completed/cancelled journeys, ratings and printable receipts in the public demo. |
| **Driver insights** | Calculates simulated earnings, average ratings, vehicle mix and city-wise activity. |
| **Connected workspace** | Authenticated rider and driver accounts, MongoDB-backed journeys, real-time status notifications and a read-only administrator dashboard. |

![RideX driver insights in a fresh isolated public demo session](docs/screenshots/driver-insights.webp)

*Driver Insights starts empty in a new demo session and populates as simulated rides are completed. The screenshots show the actual application, not design mockups.*

## Two experiences, one platform

| Explore demo | Connected workspace |
| --- | --- |
| No sign-in required | JWT-authenticated accounts |
| Simulated driver assignment and journey progression | Separate rider and driver accounts coordinate simulated bookings |
| Temporary, isolated server-side sessions | Persistent account and trip records in MongoDB |
| Full journey planner, route preview and insights | Role-specific booking, ride actions and admin summaries |
| `/demo` | `/workspace` |

A shared React sidebar switches between modes without a full page reload. Visited views remain mounted during navigation; account tokens are kept in memory, so a browser refresh requires signing in again. Public demo data never becomes account trip history. Public registration is intended to remain disabled on the hosted deployment; use local test registration for a two-account walkthrough.

## Architecture

```mermaid
flowchart TD
    U[Browser] --> R[React + Vite]
    R --> D[Public demo]
    R --> W[Connected workspace]
    R --> L[Leaflet map]
    L --> O[OpenStreetMap tiles]
    D -->|REST + session cookie| E[Node.js / Express]
    W -->|REST + JWT| E
    W <-->|Socket.IO notifications| S[Workspace socket server]
    E -->|Demo records| M[Bounded in-memory sessions]
    E -->|Accounts and rides| DB[(MongoDB / Atlas)]
    E -->|Optional road routing| OS[OSRM public routing service]
    E -->|Ride changed| S
```

The application is a single deployable service. A multi-stage Docker build compiles the React frontend and packages it with Express, which serves both the static UI and API routes. The workspace uses Socket.IO notifications to refresh authoritative ride state from the server; it does not stream actual GPS coordinates. No Redis, Kafka or microservices are required.

### Booking lifecycle

```mermaid
stateDiagram-v2
    [*] --> Requested
    Requested --> Assigned: Driver accepts
    Assigned --> Arrived: Driver arrives
    Arrived --> Ongoing: Start journey
    Ongoing --> Completed: Finish journey
    Requested --> Cancelled
    Assigned --> Cancelled
    Arrived --> Cancelled
    Completed --> [*]
    Cancelled --> [*]
```

The server validates roles, ride ownership and expected state before applying transitions. Conditional updates and MongoDB unique indexes protect against conflicting active bookings and assignments. Completed journeys can be rated by their rider.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite, React Router 7, CSS, Tailwind CSS (existing components) |
| Backend | Node.js 22 (Docker), Express, REST APIs |
| Data | MongoDB Atlas / MongoDB, Mongoose 9 |
| Authentication | JWT, bcrypt 6, role-based authorization |
| Real-time | Socket.IO / Socket.IO Client |
| Maps | Leaflet 1.9.4, OpenStreetMap, OSRM |
| Testing | Node.js built-in test runner, local HTTP + Socket.IO integration test |
| Deployment | Docker, Render, MongoDB Atlas |

## Repository structure

```text
RideX/
├── Backend/
│   ├── app.js, server.js
│   ├── models/                 # Workspace accounts and rides
│   ├── routes/                 # Demo and workspace REST APIs
│   ├── services/               # Routing, sessions, auth, rules, sockets
│   └── tests/                  # Backend unit tests
├── frontend/
│   ├── src/
│   │   ├── components/        # CityMap and shared MobilityShell
│   │   ├── pages/             # Demo and Workspace
│   │   └── lib/               # Planner, fare and demo API helpers
│   └── tests/                 # Unit tests and integration smoke test
├── docs/screenshots/
├── Dockerfile
├── .dockerignore
├── RIDEX_MOBILITY_LAB.md
└── WORKSPACE-SETUP.md
```

Legacy Google Maps-based booking code is retained in the repository but disabled in the deployed demo/workspace configuration. The enhanced experience does not require a Google Maps key.

## Run locally

### Option A — Public demo (fastest)

Prerequisites: Git, Docker, and an internet connection for map tiles and optional routing. Node.js 22 or newer is recommended for running tests outside Docker.

```bash
git clone --branch ridex-enhancement https://github.com/aman07052005/RideX-Real-Time-Ride-Booking-Platform-.git
cd RideX-Real-Time-Ride-Booking-Platform-
docker build -t ridex .
docker run --rm --name ridex-demo -p 127.0.0.1:3000:3000 ridex
```

Open <http://localhost:3000/demo>. No database, signup or API key is required. Stop the container with `Ctrl+C`.

### Option B — Connected workspace

Create an isolated local MongoDB instance. The following commands assume the network, volume and container do not already exist:

```bash
docker network create ridex-net
docker volume create ridex-workspace-data
docker run -d --name ridex-mongo --network ridex-net -v ridex-workspace-data:/data/db mongo:7
```

Create `Backend/.env.workspace` with the following values. Replace the placeholders with your own private credentials.

```dotenv
DEMO_ONLY=true
OSRM_ENABLED=true
DEMO_SECURE_COOKIE=false
PORT=3000
WORKSPACE_ENABLED=true
WORKSPACE_SIGNUP=true
DB_CONNECT=mongodb://ridex-mongo:27017/ridex_workspace_test
WORKSPACE_JWT_SECRET=REPLACE_WITH_RANDOM_SECRET_AT_LEAST_32_CHARACTERS
WORKSPACE_ADMIN_EMAIL=admin@example.test
WORKSPACE_ADMIN_PASSWORD=REPLACE_WITH_UNIQUE_STRONG_PASSWORD
WORKSPACE_ORIGIN=http://localhost:3004
```

Generate a JWT secret locally using `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. The administrator password must meet the application's 12–72-byte constraints. Use only fictional accounts in the local test environment. The database has no published host port.

```bash
docker build -t ridex .
docker run -d --name ridex-workspace --network ridex-net -p 127.0.0.1:3004:3000 --env-file Backend/.env.workspace ridex
docker logs ridex-workspace
```

Open <http://localhost:3004/workspace>. Register a rider and driver in the same city in separate browser tabs, request a simulated trip, accept it as the driver, advance the status and rate the completed trip. Use the private administrator account to view aggregate statistics.

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Application health endpoint |
| GET | `/api/demo/state` | Isolated demo session and routing status |
| POST | `/api/demo/route` | Request road route for selected landmarks |
| POST | `/api/demo/book` | Create a simulated booking |
| POST | `/api/demo/action`, `/api/demo/rate` | Progress or rate a demo ride |
| GET | `/api/workspace/config` | Workspace availability and signup configuration |
| POST | `/api/workspace/register`, `/api/workspace/login` | Account creation (if enabled) and authentication |
| GET | `/api/workspace/state` | Role-specific data (authenticated) |
| POST | `/api/workspace/book`, `/api/workspace/action`, `/api/workspace/rate` | Authorized booking, transition and rating actions |

Workspace endpoints require a bearer JWT after login, except for public configuration, registration and login. The authenticated Socket.IO server uses `/workspace-socket` and sends `workspace:changed` notifications to relevant account, city-driver and admin rooms.

## Testing

Run from the repository root (Node.js 22+):

```bash
node --test frontend/tests/demo.test.mjs frontend/tests/planner.test.mjs Backend/tests/demo-session.test.js Backend/tests/workspace-rules.test.js
```

For the production frontend build and dependency audits:

```bash
cd frontend
npm ci
npm run build
npm audit --omit=dev
cd ../Backend
npm ci
npm audit --omit=dev
cd ..
```

With the dedicated **local** workspace running on port 3004 and local signup enabled, run:

```bash
node frontend/tests/workspace-smoke.mjs
```

The smoke test creates fictional accounts and a simulated ride in the test database. It checks authentication, role restrictions, duplicate booking rejection, Socket.IO notifications, full ride lifecycle, stored history and ratings. Do not run it against the public database.

### Verified results — 11 December 2026

| Check | Recorded result |
| --- | --- |
| Automated unit tests | 27 passed, 0 failed |
| Local integration smoke test | Passed |
| Frontend production build | Passed |
| npm production dependency audits | 0 reported vulnerabilities in both frontend and backend |
| Docker runtime | Passed |
| MongoDB Atlas connectivity | Connected |
| Render deployment | Successful; public demo opened in Incognito |

These are point-in-time results from the local development and deployment logs, not a continuous integration badge or a security certification. Frontend development dependency warnings remain subject to review. Live OSRM responses and all hosted workspace flows require separate verification.

## Deployment and configuration

The hosted service runs on Render with MongoDB Atlas. Use a single Docker web service built from the repository root, `/health` as the health check, and the following deployment environment settings:

| Variable | Hosted setting |
| --- | --- |
| `DEMO_ONLY` | `true` |
| `OSRM_ENABLED` | `true` for light demo use; disable if quota/availability requires |
| `DEMO_SECURE_COOKIE` | `true` for HTTPS |
| `PORT` | `3000` (match service configuration) |
| `WORKSPACE_ENABLED` | `true` for authenticated workspace |
| `WORKSPACE_SIGNUP` | `false` until registration safeguards are reviewed |
| `WORKSPACE_ORIGIN` | Exact public HTTPS origin, no trailing slash |
| `DB_CONNECT` | Private Atlas URI with a dedicated database user |
| `WORKSPACE_JWT_SECRET` | Unique random secret |
| `WORKSPACE_ADMIN_EMAIL`, `WORKSPACE_ADMIN_PASSWORD` | Private administrator bootstrap credentials |

Never commit real environment files. Restrict Atlas network access to required hosting IP ranges, use least-privilege database permissions and rotate exposed credentials. The administrator bootstrap creates an account only when absent; updating the environment password alone does not reset an existing account. Keep the legacy booking routes disabled for this deployment.

## Scope and limitations

- Curated public landmarks only; no arbitrary address autocomplete or live user location collection.
- OSRM provides modeled road distance and travel time, not real-time traffic. If unavailable, estimates are clearly labeled. The workspace preview uses a straight-line map; the public demo can display road geometry.
- Public map/routing services are subject to usage policies and availability. The backend limits and caches upstream routing requests; the public demo endpoint is not intended for commercial load.
- Demo sessions are temporary and may expire or disappear after server restart. Workspace trip records are stored in MongoDB.
- Vehicle movement, rides, revenue and receipts represent simulated data; no real payments or transportation.
- Free Render hosting can sleep. No performance or uptime guarantee is claimed.

## Documentation & credits

- [Mobility Lab development notes](RIDEX_MOBILITY_LAB.md)
- [Connected workspace setup](WORKSPACE-SETUP.md)
- [OpenStreetMap attribution and tile policy](https://operations.osmfoundation.org/policies/tiles/)
- [OpenStreetMap copyright](https://www.openstreetmap.org/copyright)
- [Leaflet](https://leafletjs.com/) · [OSRM](https://project-osrm.org/)

**Author:** [Aman Yadav · @aman07052005](https://github.com/aman07052005)

---
<div align="center">

Built as a full-stack engineering portfolio project, with a focus on explainable business logic, reliable booking workflows and accessible demos.

[Explore RideX](https://ridex-mobility.onrender.com/demo)

</div>
