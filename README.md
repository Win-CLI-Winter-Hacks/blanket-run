# Blanket Run

**Smart Donation & Volunteer Management Platform** — a centralized, serverless platform helping donation collection centres, shelters, and volunteers coordinate winter blanket and jacket drives with accurate inventory, priority-based allocation recommendations, and atomic pickup claims.

Built as a 3-member hackathon MVP from **Win-CLI** team for **Winter Hacks** Hackathon.

---

## Live Demo

- **Application URL:** [https://main.d300oaxv0vl0gw.amplifyapp.com/](https://main.d300oaxv0vl0gw.amplifyapp.com/)

### Demo Credentials

> These are dedicated sandbox demo accounts for evaluating the live app. Do not store real personal or production credentials here.

| Role | Username (ID) | Password | Access |
| --- | --- | --- | --- |
| **Administrator** | `demoAdmin` | `demoAdmin@123` | Full dashboard, donations & shelters management, allocations, and all deliveries |
| **Volunteer** | `demoVolunteer` | `demoVolunteer@123` | Browse recommendations & stock, claim pickups, and update own deliveries |

---

## Overview

Winter donation drives often break down across spreadsheets and chat groups, causing stale stock counts, duplicate volunteer pickups, and unmet urgent demand. **Blanket Run** provides a single source of truth across three tightly integrated components:

1. **React Frontend (`frontend/`)** — Role-based UI for administrators and volunteers, hosted on AWS Amplify.
2. **AWS Serverless Backend (`backend/`)** — Node.js Lambda functions behind API Gateway HTTP API, authenticated with Amazon Cognito and persisted in Amazon DynamoDB with atomic transactions to prevent overselling.
3. **Allocation Engine (`allocation-engine/`)** — Zero-dependency, deterministic priority-based matching engine that recommends distributions while keeping recommendations strictly separate from confirmed reservations.

---

## Key Features

- **Role-Based Access (Cognito):** Separate `admins` and `volunteers` groups with 30-minute in-memory sessions.
- **Donation Inventory:** Track `blanket` and `jacket` stock across collection centres with `total`, `available`, `reserved`, and `delivered` quantities.
- **Shelter Needs Management:** Register shelters with urgency levels (`High`, `Medium`, `Low`), item requirements, fulfilled counts, and reserved counts.
- **Smart Allocation Recommendations:**
  - Matches like item types only (`blanket` → `blanket`, `jacket` → `jacket`).
  - Processes `high` → `medium` → `low` priority shelters, tie-breaking by largest total outstanding demand descending, then `shelterId` ascending.
  - Calculates `outstandingDemand = max(0, required - fulfilled - reserved)` and flags requirement reductions below existing fulfilled/reserved quantities (`reviewFlags`).
  - Reports partial fulfillment and explicit `unmetDemand`, and prefers nearby centres via Haversine distance when all coordinates are usable.
  - Clearly labels all outputs as non-binding (`isReservation: false`).
- **Duplicate-Claim Prevention & Idempotency:** `POST /deliveries/claim` runs a DynamoDB transaction checking stock, shelter capacity, volunteer existence, and `deliveryId` uniqueness (`Idempotency-Key` safe replay; `409 Conflict` on race conditions or mismatched replays).
- **Atomic Status Transitions:** One-way `claimed → delivered` and `claimed → cancelled` updates commit inventory, shelter, and delivery changes together.

---

## Architecture

```mermaid
flowchart LR
    U["Admin / Volunteer Browser"] --> F["React + Vite Frontend (AWS Amplify)"]
    F --> C["Amazon Cognito User Pool"]
    F --> G["API Gateway HTTP API"]
    G --> L["AWS Lambda Handlers (Node.js 22)"]
    L --> A["Allocation Engine (@blanket-run/allocation-engine)"]
    L --> D["Amazon DynamoDB (donations, shelters, volunteers, deliveries)"]
    L --> W["Amazon CloudWatch Logs"]
```

### Repository Structure

```text
blanket-run/
├── .github/workflows/ci.yml      # Merge-conflict check & CI checks for all 3 modules
├── amplify.yml                   # AWS Amplify build spec for frontend/dist
├── allocation-engine/            # Member 3 — Priority matching, validation, Lambda factory & tests
│   ├── data/sample-data.json     # Illustrative dataset matching PRD scenario
│   ├── src/algorithms/           # allocateDonations.js
│   ├── src/services/             # allocationService.js
│   ├── src/utils/                # validation.js, distance.js
│   ├── src/index.js              # Public module exports
│   └── tests/allocation.test.js  # 18 built-in node:test cases
├── backend/                      # Member 2 — Serverless Framework v4, Lambdas & DynamoDB repos
│   ├── scripts/smoke.js          # End-to-end API smoke test
│   ├── serverless.yml            # HTTP API, Cognito, DynamoDB tables & IAM roles
│   └── src/                      # config, handlers, repositories, services
├── frontend/                     # Member 1 — React 18 + Vite 5 + Tailwind CSS 3 app
│   └── src/                      # components, pages (Home, Login, Dashboard, Donations, Shelters, Volunteers, Deliveries), services
├── docs/                         # Architecture, API, schema, setup & allocation specs
└── shared/                       # Placeholder shared constants/schemas directory
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, React Router 6, Axios, Lucide React, AWS SDK Cognito Identity Provider |
| **Backend** | AWS Lambda (Node.js `>=22`), Amazon API Gateway (HTTP API), Amazon DynamoDB (on-demand), Amazon Cognito, Serverless Framework v4, AWS SDK v3 |
| **Allocation Engine** | Pure JavaScript (CommonJS, zero runtime dependencies), built-in `node:test` & `node:assert/strict` |
| **Hosting & CI** | AWS Amplify Hosting, Amazon CloudWatch, GitHub Actions |

---

## API Overview

All data routes require `Authorization: Bearer <cognito-access-token>`.

| Method & Path | Access | Purpose |
| --- | --- | --- |
| `GET /auth/config` | Public | Returns Cognito region and app client ID |
| `GET /auth/me` | Authenticated | Returns current account ID, username, and role |
| `GET /donations` | Authenticated | Lists donations (optional `?itemType=blanket\|jacket`) |
| `POST /donations` | Admin | Creates a donation record |
| `PATCH /donations/{donationId}` | Admin | Updates centre details, location, or total quantity |
| `GET /shelters` | Authenticated | Lists shelters, requirements, reserved & fulfilled counts |
| `POST /shelters` | Admin | Registers a shelter |
| `PATCH /shelters/{shelterId}` | Admin | Updates shelter details or requirements |
| `GET /deliveries` | Authenticated | Lists all deliveries (admin) or own deliveries (volunteer) |
| `POST /deliveries/claim` | Volunteer | Atomically reserves stock and creates a delivery |
| `PATCH /deliveries/status` | Volunteer / Admin | Transitions `claimed` → `delivered` or `cancelled` |
| `GET /allocations/recommendations` | Authenticated | Generates non-binding recommendations (`isReservation: false`) |

See [docs/api-documentation.md](docs/api-documentation.md) and [docs/allocation-integration-contract.md](docs/allocation-integration-contract.md) for full request/response contracts and error codes.

---

## Local Setup & Verification

### 1. Allocation Engine Tests

```powershell
cd allocation-engine
npm run test:verbose
```

No `npm install` is required (zero external dependencies; requires Node.js `>=18`).

### 2. Frontend (Local Dev Server)

```powershell
cd frontend
npm ci
$env:VITE_API_BASE_URL = 'https://<YOUR_API_ID>.execute-api.ap-southeast-2.amazonaws.com'
npm run dev -- --host localhost --port 5173 --strictPort
```

Open `http://localhost:5173` and sign in with a Cognito account from the configured API stack.

### 3. Backend Deployment (AWS Sandbox)

```powershell
cd backend
npm ci
npx serverless login
npm run deploy -- --stage dev --region ap-southeast-2
```

For full deployment, Cognito user invitation, Amplify Hosting, and smoke-test steps, follow [docs/setup-guide.md](docs/setup-guide.md).

---

## Documentation

- [docs/architecture.md](docs/architecture.md) — System & AWS backend overview
- [docs/api-documentation.md](docs/api-documentation.md) — REST API contract & error codes
- [docs/database-schema.md](docs/database-schema.md) — DynamoDB tables & transaction invariants
- [docs/setup-guide.md](docs/setup-guide.md) — Deployment, Cognito, Amplify & smoke-test guide
- [docs/allocation-algorithm.md](docs/allocation-algorithm.md) — Priority heuristic, tie-breaks & worked example
- [docs/allocation-integration-contract.md](docs/allocation-integration-contract.md) — Recommendations contract, edge-case results & handoffs

---

## Team

| Name | Role | GitHub | LinkedIn |
| --- | --- | --- | --- |
| **Kunal Solanki** *(Team Leader)* | Integration & Allocation Engine | [KunalSolanki01](https://github.com/KunalSolanki01) | [kunal-solanki-642220321](https://www.linkedin.com/in/kunal-solanki-642220321/) |
| **Shankar Soni** | Frontend | [Shankar-soni-2006](https://github.com/Shankar-soni-2006) | [shankar-soni-82b246337](https://www.linkedin.com/in/shankar-soni-82b246337) |
| **Nishiraj Singh Panwar** | AWS & Backend | [nishirajsingh](https://github.com/nishirajsingh) | [nishiraj-singh-panwar](https://www.linkedin.com/in/nishiraj-singh-panwar/) |
