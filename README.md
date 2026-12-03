# CivicLoop

Public complaint and work tracking for city issues. A citizen reports a problem (pothole, garbage, blocked drain, water leak), the system routes it to the right department, a coordinator assigns a field worker, the worker does the job and uploads proof, and the coordinator approves it or sends it back for rework.

Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **MongoDB (Mongoose)**, **JWT auth**, and **Leaflet / OpenStreetMap** for maps.

---

## Table of contents

1. [Quick start](#quick-start)
2. [Environment variables](#environment-variables)
3. [Scripts](#scripts)
4. [Seeded demo data](#seeded-demo-data)
5. [Walkthrough with the seed data](#walkthrough-with-the-seed-data)
6. [How it works](#how-it-works)
7. [API reference](#api-reference)
8. [Data model](#data-model)
9. [Project structure](#project-structure)
10. [Uploads](#uploads)
11. [Deployment notes](#deployment-notes)
12. [Troubleshooting](#troubleshooting)

---

## Quick start

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local     # then set JWT_SECRET and MONGODB_URI (see below)
npm run seed                   # load the demo data into MongoDB
npm run dev                    # http://localhost:3000
```

Sign in with any seeded account below. The password for all of them is `CivicLoop123!`.

Production build:

```bash
npm run build
npm start
```

---

## Environment variables

Set in `.env.local` (copy from `.env.example`).

| Variable | Default | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | none, **required** | Signs login tokens. The API refuses to start without it. Use a long random string. |
| `MONGODB_URI` | none, **required** | MongoDB connection string. Put the database name before the `?` (for example `.../civicloop?appName=Cluster0`) and URL-encode special characters in the password (`@` becomes `%40`). |
| `MONGODB_DNS_SERVERS` | empty | Optional, for example `8.8.8.8,1.1.1.1`. Use it if your network fails with `querySrv ECONNREFUSED` when connecting to an `mongodb+srv://` cluster. |
| `UPLOAD_DIR` | `./uploads` | Where complaint and work photos are stored on disk. |
| `AUTO_SEED` | `true` in `.env.example` | When `true`, an **empty** database is seeded on the first API request. Existing data is never overwritten. |
| `SEED_DEMO_PASSWORD` | `CivicLoop123!` | Password given to every demo account by `npm run seed`. |
| `NEXT_PUBLIC_API_URL` | empty | Leave empty to call the same-origin `/api`. Set only if the API runs elsewhere. |

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server on port 3000. |
| `npm run build` | Production build. |
| `npm start` | Run the production build. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run seed` | Upsert departments, demo accounts, sample complaints and placeholder images. Safe to re-run: it resets the demo accounts and the five sample complaints. |
| `npm test` | Unit tests for the validation helpers. |

---

## Seeded demo data

`npm run seed` creates **4 departments, 10 accounts and 5 complaints**.

### Departments

| Code | Name | Complaint category routed here |
| --- | --- | --- |
| `SANITATION` | Sanitation | `GARBAGE` |
| `ROAD_INFRASTRUCTURE` | Road Infrastructure | `ROAD_DAMAGE` |
| `DRAINAGE` | Drainage | `DRAINAGE` |
| `WATER_MANAGEMENT` | Water Management | `WATER_LEAKAGE` |

### Accounts

All passwords: `CivicLoop123!`

| Role | Name | Email | Department |
| --- | --- | --- | --- |
| Citizen | Asha Citizen | `citizen@civicloop.local` | none |
| Coordinator | Ramesh Road Coordinator | `coordinator.roads@civicloop.local` | Road Infrastructure |
| Coordinator | Meena Sanitation Coordinator | `coordinator.sanitation@civicloop.local` | Sanitation |
| Coordinator | Karthik Drainage Coordinator | `coordinator.drainage@civicloop.local` | Drainage |
| Coordinator | Divya Water Coordinator | `coordinator.water@civicloop.local` | Water Management |
| Worker | Vikram Road Worker | `worker.roads1@civicloop.local` | Road Infrastructure |
| Worker | Suresh Road Worker | `worker.roads2@civicloop.local` | Road Infrastructure |
| Worker | Priya Sanitation Worker | `worker.sanitation1@civicloop.local` | Sanitation |
| Worker | Arun Drainage Worker | `worker.drainage1@civicloop.local` | Drainage |
| Worker | Neha Water Worker | `worker.water1@civicloop.local` | Water Management |

### Sample complaints

All five belong to Asha Citizen and sit at different points of the workflow, so every screen has something to show.

| ID | Title | Category | Status | Assigned worker | Location |
| --- | --- | --- | --- | --- | --- |
| `seed-complaint-01` | Large pothole near main bus stop | Road damage | **SUBMITTED** | none | Opposite Central Bus Stand main entrance (11.0168, 76.9558) |
| `seed-complaint-02` | Overflowing garbage bin on Market Road | Garbage | **ASSIGNED** | Priya Sanitation Worker | Near Market Road vegetable stalls (11.0192, 76.9605) |
| `seed-complaint-03` | Blocked storm drain at 3rd Cross | Drainage | **IN_PROGRESS** | Arun Drainage Worker | 3rd Cross Street corner near pharmacy (11.0145, 76.9512) |
| `seed-complaint-04` | Water pipe leakage near school gate | Water leakage | **REWORK_REQUIRED** | Neha Water Worker | Government Primary School main gate (11.0210, 76.9530) |
| `seed-complaint-05` | Damaged speed breaker on Lake View Road | Road damage | **RESOLVED** | Vikram Road Worker | Lake View Road near East Park (11.0120, 76.9620) |

Extra detail on the assigned ones:

- **02** has instructions: "Clear the bin and sanitize the surrounding pavement." Assigned by Meena.
- **03** has instructions: "Remove debris and flush the drain outlet." Assigned by Karthik.
- **04** has instructions: "Replace damaged coupling and verify pressure." Its latest work update (`seed-update-01`) was sent back by Divya with the reason "Minor seepage is still visible in the photo. Please replace the rubber gasket and upload a dry-joint photo."
- **05** has instructions: "Rebuild the damaged section and paint warning stripes." Its work update ("Resurfaced the damaged speed breaker with fresh asphalt and repainted reflective stripes.") was approved by Ramesh.

Every complaint has a 1x1 placeholder PNG as its original photo, and 04 and 05 also have one as completion evidence, so galleries render.

### Full seed records

Exactly what `src/lib/server/seed.ts` writes. Each complaint also gets one timeline event, `COMPLAINT_SUBMITTED` ("Complaint submitted by citizen.").

#### `seed-complaint-01`: SUBMITTED

| Field | Value |
| --- | --- |
| Title | Large pothole near main bus stop |
| Description | Deep pothole on the left lane near the central bus stop causing traffic slowdowns and water accumulation. |
| Category / department | `ROAD_DAMAGE` / `ROAD_INFRASTRUCTURE` |
| Location | 11.0168, 76.9558, "Opposite Central Bus Stand main entrance" |
| Assigned worker | none |
| Work update | none |

#### `seed-complaint-02`: ASSIGNED

| Field | Value |
| --- | --- |
| Title | Overflowing garbage bin on Market Road |
| Description | Public waste bin has not been cleared for two days and waste is spilling onto the footpath. |
| Category / department | `GARBAGE` / `SANITATION` |
| Location | 11.0192, 76.9605, "Near Market Road vegetable stalls" |
| Assigned worker / by | `worker.sanitation1@civicloop.local` / `coordinator.sanitation@civicloop.local` |
| Instructions | Clear the bin and sanitize the surrounding pavement. |
| Work update | none |

#### `seed-complaint-03`: IN_PROGRESS

| Field | Value |
| --- | --- |
| Title | Blocked storm drain at 3rd Cross |
| Description | Stormwater drain grate is clogged with silt and plastic debris, causing standing water along the curb. |
| Category / department | `DRAINAGE` / `DRAINAGE` |
| Location | 11.0145, 76.9512, "3rd Cross Street corner near pharmacy" |
| Assigned worker / by | `worker.drainage1@civicloop.local` / `coordinator.drainage@civicloop.local` |
| Instructions | Remove debris and flush the drain outlet. |
| Work update | none |

#### `seed-complaint-04`: REWORK_REQUIRED

| Field | Value |
| --- | --- |
| Title | Water pipe leakage near school gate |
| Description | Continuous clean water leakage from a roadside supply joint next to the primary school gate. |
| Category / department | `WATER_LEAKAGE` / `WATER_MANAGEMENT` |
| Location | 11.0210, 76.9530, "Government Primary School main gate" |
| Assigned worker / by | `worker.water1@civicloop.local` / `coordinator.water@civicloop.local` |
| Instructions | Replace damaged coupling and verify pressure. |
| Work update | `seed-update-01`, status `REWORK_REQUESTED` |
| Work update text | Tightened the pipe joint and cleared standing water around the valve. |
| Review reason | Minor seepage is still visible in the photo. Please replace the rubber gasket and upload a dry-joint photo. |

#### `seed-complaint-05`: RESOLVED

| Field | Value |
| --- | --- |
| Title | Damaged speed breaker on Lake View Road |
| Description | Broken concrete speed breaker leaving exposed sharp edges across the northbound lane. |
| Category / department | `ROAD_DAMAGE` / `ROAD_INFRASTRUCTURE` |
| Location | 11.0120, 76.9620, "Lake View Road near East Park" |
| Assigned worker / by | `worker.roads1@civicloop.local` / `coordinator.roads@civicloop.local` |
| Instructions | Rebuild the damaged section and paint warning stripes. |
| Work update | `seed-update-01`, status `APPROVED` |
| Work update text | Resurfaced the damaged speed breaker with fresh asphalt and repainted reflective stripes. |
| Review reason | none (approved) |

#### Seeding behaviour

- `npm run seed` upserts departments and accounts, then replaces the five complaints, so re-running resets the demo data.
- With `AUTO_SEED=true`, an empty database is seeded on the first API request. Existing data is left alone, apart from rewriting any placeholder images missing from `UPLOAD_DIR`.
- All demo accounts share `SEED_DEMO_PASSWORD`, default `CivicLoop123!`.

---

## Walkthrough with the seed data

Use separate browser profiles or private windows to stay signed in as several roles at once.

**1. Coordinator assigns a new complaint** (seed-complaint-01, SUBMITTED)
Sign in as `coordinator.roads@civicloop.local`. Open **Department Queue**, then the pothole complaint. Pick Vikram or Suresh from the worker list, add instructions, and assign. Status becomes ASSIGNED. You could also reject it with a reason of at least 10 characters.

**2. Worker does the job** (seed-complaint-02, ASSIGNED)
Sign in as `worker.sanitation1@civicloop.local`. Open **Assigned Tasks**, open the garbage complaint and press **Start work**. Status becomes IN_PROGRESS.

**3. Worker submits proof** (seed-complaint-03, IN_PROGRESS)
Sign in as `worker.drainage1@civicloop.local`. Open the drain complaint, write a completion description of at least 20 characters, attach 1 to 3 photos and submit. Status becomes COMPLETION_SUBMITTED.

**4. Coordinator reviews**
Sign in as `coordinator.drainage@civicloop.local`, open the same complaint and either **Approve** (RESOLVED) or **Request rework** with a reason (REWORK_REQUIRED).

**5. Rework loop** (seed-complaint-04, REWORK_REQUIRED)
Sign in as `worker.water1@civicloop.local`. The coordinator's rework reason is shown. Press **Start work** again (the same worker keeps the complaint), then submit a new work update.

**6. Citizen view** (everything)
Sign in as `citizen@civicloop.local` to see all five complaints, their timelines, maps and photos. Use **Report Issue** to file a new one: pick a category, drop a pin or use your current location, add 1 to 3 photos.

**7. Permission checks to try**
- `coordinator.water@civicloop.local` cannot open the roads complaint (403).
- `worker.roads2@civicloop.local` cannot open complaint 05, which is assigned to Vikram.
- A citizen cannot open `/coordinator/dashboard`; they are redirected to their own dashboard.

New accounts created on the Register page are always **citizens**. Coordinators and workers exist only through the seed.

---

## How it works

### Complaint lifecycle

```
DRAFT ──submit──▶ SUBMITTED ──assign──▶ ASSIGNED ──start──▶ IN_PROGRESS
                      │                                          │
                   reject                              submit work update
                      ▼                                          ▼
                  REJECTED                          COMPLETION_SUBMITTED
                                                     │               │
                                                  approve          rework
                                                     ▼               ▼
                                                 RESOLVED      REWORK_REQUIRED
                                                                     │
                                                                  start again
                                                                     ▼
                                                                IN_PROGRESS
```

- `RESOLVED` and `REJECTED` are final.
- Only a coordinator can resolve a complaint.
- Submitting a complaint sets its department from its category on the server; the client cannot choose it.
- Every transition is a guarded update: the SQL `WHERE` pins the current status, so two simultaneous requests cannot both win.
- Each transition appends a row to the append-only activity timeline.

### Roles and visibility

| Role | Can see | Can do |
| --- | --- | --- |
| Citizen | Own complaints | Create, upload photos, submit |
| Coordinator | Complaints of own department | Assign, reject, approve, request rework, list own department's workers |
| Worker | Complaints assigned to them | Start work, create and submit work updates with photos |

Every request re-checks role, department, assignment and the account's active flag against the database, not just the token.

### Frontend behaviour

- Pages refresh by polling the API every 5 seconds (no websockets).
- The session token is stored in `localStorage` under `civicloop.token` and sent as a bearer token. The profile reloads every 30 seconds.
- Route guards are per-role `layout.tsx` files that wrap `ProtectedRoute`. A wrong role is redirected to its own dashboard.
- Photos need the token, so they load through authenticated requests and are shown as blob URLs.
- `src/lib/router.tsx` adapts react-router style calls (`Link`, `NavLink`, `useNavigate`, `useParams`, `Navigate`) to `next/navigation`.
- Leaflet components load through `next/dynamic` with SSR off.

### Logging

When someone registers, the server console prints
`[auth] account created: <email> (<name>) role=CITIZEN uid=<uuid>`.
Passwords and hashes are never logged. Seeded accounts are not logged because the seed script bypasses the register route.

---

## API reference

All routes are under `/api`. Responses use one envelope:

```json
{ "success": true, "data": { } }
{ "success": false, "error": { "code": "permission-denied", "message": "..." } }
```

| Code | HTTP |
| --- | --- |
| `invalid-argument` | 400 |
| `unauthenticated` | 401 |
| `permission-denied` | 403 |
| `not-found` | 404 |
| `already-exists`, `failed-precondition` | 409 |
| `internal` | 500 |

Send `Authorization: Bearer <token>` on everything except health, register and login.

| Method and path | Role | Body | Result |
| --- | --- | --- | --- |
| `GET /health` | public | none | `{ success: true }` |
| `POST /auth/register` | public | `fullName` (2-80), `email`, `password` (8+) | `{ token, profile }`, always a citizen |
| `POST /auth/login` | public | `email`, `password` | `{ token, profile }`, token valid 7 days |
| `GET /auth/me` | any | none | profile |
| `PATCH /auth/me` | any | `fullName` | updated profile |
| `GET /departments` | any | none | departments |
| `GET /departments/:id/workers` | coordinator (own dept) | none | active workers |
| `GET /complaints` | any | none | up to 25, newest first, scoped by role |
| `POST /complaints` | citizen | `title` (5-100), `description` (20-500), `category`, `location` | `{ complaintId }` as DRAFT |
| `GET /complaints/:id` | any who may read it | none | complaint |
| `GET /complaints/:id/events` | any who may read it | none | timeline |
| `GET /complaints/:id/work-updates` | any who may read it | none | work updates |
| `POST /complaints/:id/submit` | citizen (owner) | `imagePaths` (1-3) | DRAFT to SUBMITTED |
| `POST /complaints/:id/assign` | coordinator | `workerId`, `workerInstructions?` (max 300) | SUBMITTED to ASSIGNED |
| `POST /complaints/:id/reject` | coordinator | `reason` (10-300) | SUBMITTED to REJECTED |
| `POST /complaints/:id/start` | worker (assigned) | none | ASSIGNED or REWORK_REQUIRED to IN_PROGRESS |
| `POST /complaints/:id/work-updates` | worker (assigned) | `description` (20-500) | `{ workUpdateId }` as DRAFT |
| `POST /complaints/:id/work-updates/:wuId/submit` | worker (assigned) | `imagePaths` (1-3) | IN_PROGRESS to COMPLETION_SUBMITTED |
| `POST /complaints/:id/approve` | coordinator | none | COMPLETION_SUBMITTED to RESOLVED |
| `POST /complaints/:id/rework` | coordinator | `reason` (10-300) | COMPLETION_SUBMITTED to REWORK_REQUIRED |
| `POST /uploads` | citizen or worker | multipart: `path`, `file` | `{ path }` |
| `GET /uploads/<path>` | any who may read the complaint | none | image bytes |

`location` is `{ latitude (-90..90), longitude (-180..180), addressDescription (3-150) }`.
`category` is one of `GARBAGE`, `ROAD_DAMAGE`, `DRAINAGE`, `WATER_LEAKAGE`.

Example:

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"citizen@civicloop.local","password":"CivicLoop123!"}' | jq -r .data.token)

curl -s http://localhost:3000/api/complaints -H "authorization: Bearer $TOKEN"
```

---

## Data model

Data lives in MongoDB, one collection per type, defined with Mongoose in `src/lib/server/db.ts`. Field names are camelCase and timestamps are ISO strings, so the API returns the stored objects as they are (without `_id` and `passwordHash`).

| Collection | Contents |
| --- | --- |
| `users` | `uid`, `email` (unique), `fullName`, `passwordHash` (bcrypt), `role`, `departmentId`, `isActive`, `createdAt` |
| `departments` | `code` (unique), `name`, `isActive` |
| `complaints` | `complaintId` (unique), citizen, title, description, category, department, status, `location` (latitude, longitude, address description), original image paths, assigned worker / by / at, worker instructions, latest work update id, created / submitted / updated / resolved timestamps |
| `work_updates` | unique on `(complaintId, workUpdateId)`; worker, description, status (`DRAFT`, `SUBMITTED`, `APPROVED`, `REWORK_REQUESTED`), image paths, review fields |
| `events` | unique on `(complaintId, eventId)`; type, actor id and role, message, time. Types: `COMPLAINT_SUBMITTED`, `COMPLAINT_REJECTED`, `WORKER_ASSIGNED`, `WORK_STARTED`, `WORK_UPDATE_SUBMITTED`, `WORK_APPROVED`, `REWORK_REQUESTED`, `REWORK_STARTED` |

How data access works:

- The connection is opened once per server process and reused (`connectDb()`), with a few automatic retries for transient network or DNS errors.
- Status changes are single atomic updates that only match while the complaint is still in the expected status, so two simultaneous requests cannot both win.
- `tx()` wraps multi-step actions (work-update submit, approve, rework, assign) in a MongoDB transaction. If any step fails, none of the writes stay. Transactions need a replica set; Atlas clusters have one.
- `npm run seed` is idempotent: every record is an upsert, so re-running resets the demo data without duplicating it.

---

## Project structure

```
src/
  app/
    layout.tsx, providers.tsx, globals.css
    page.tsx                      landing
    login/ register/ dashboard/
    citizen/      dashboard, complaints/new, complaints/[id]   (layout guards role)
    coordinator/  dashboard, complaints/[id]
    worker/       dashboard, complaints/[id]
    api/          route handlers (see API reference)
  components/     common, complaints, layout, maps
  features/       auth, citizen, coordinator, worker (page components)
  services/       API clients and 5s polling subscriptions
  lib/
    api.ts        fetch wrapper, token storage, poll()
    router.tsx    react-router style adapter over next/navigation
    constants.ts  labels, role dashboard paths, image limits
    server/       db, auth, helpers, validation, uploads, seed, http wrapper
  types/, hooks/, utils/
scripts/seed.ts   CLI for npm run seed
test/             node:test unit tests
```

Server code pattern: each route is `authedRoute([roles], handler)` from `src/lib/server/http.ts`. It connects to MongoDB once per process, authenticates, checks the role, and turns thrown `AppError`s into the error envelope.

---

## Uploads

- 1 to 3 images per submission, 5 MB each, JPEG, PNG or WebP.
- The server checks the declared type **and** the file's magic bytes.
- Paths are fixed layouts and enforced per role:
  - Citizen photos: `complaints/{complaintId}/original/{citizenUid}/{file}`, only while the complaint is DRAFT.
  - Worker photos: `complaints/{complaintId}/workUpdates/{workUpdateId}/{workerUid}/{file}`, only while the complaint is IN_PROGRESS and the work update is a DRAFT of that worker.
- Files are written with exclusive create, so an existing path returns `already-exists`. Path traversal outside `UPLOAD_DIR` is rejected.
- On submit the server confirms every listed file exists under the expected prefix.

---

## Deployment notes

- Data is in MongoDB, so any host works for the data. **Uploaded photos are still written to local disk** (`UPLOAD_DIR`), so for real use pick a host with a persistent disk (a VPS, Render or Fly with a volume). On serverless hosts such as Vercel the photos go to `/tmp` and disappear.
- Set `JWT_SECRET`, `MONGODB_URI` and, for a first run, `AUTO_SEED=true` in the host's environment settings. `.env.local` is not in git.
- In Atlas, allow your host's IP address under Network Access (or `0.0.0.0/0` for a demo).
- Set a strong `JWT_SECRET`. Set `AUTO_SEED=false` in production unless you want demo accounts, because they all share a known password.
- Never commit `.env.local` or paste the connection string into code; it holds your database password.

---

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `JWT_SECRET is not set` | Copy `.env.example` to `.env.local` and set it, then restart. |
| Login says invalid email or password on a fresh clone | The database is empty. Run `npm run seed`, or set `AUTO_SEED=true`. |
| Seeded complaints show broken images | Run `npm run seed` again; it rewrites the placeholder images. |
| Map is blank or grey | Leaflet tiles load from `tile.openstreetmap.org`; check you are online. |
| Uploads return `already-exists` | A file already exists at that path. The client generates a new name per file, so retry from the form. |
| `querySrv ECONNREFUSED` on connect | Your DNS resolver refuses SRV lookups. Set `MONGODB_DNS_SERVERS=8.8.8.8,1.1.1.1`, or use Atlas's non-SRV connection string. |
| `MongooseServerSelectionError` or timeout | Atlas Network Access does not allow your IP, or the URI is wrong (check user, password encoding, database name). |
| `MONGODB_URI is not set` | Add it to `.env.local` (or the host's environment settings). |
| Wiped everything and want it back | Delete the collections (or drop the database) in Atlas and `uploads/`, then `npm run seed`. |
