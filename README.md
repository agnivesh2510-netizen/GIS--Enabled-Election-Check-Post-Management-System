# Election Check Post Management System

## Live demo

**https://election-checkpost.onrender.com**

Open it in any browser, phone or laptop. Nothing to install, no Docker, no commands.

| Role | Email | Password |
| --- | --- | --- |
| Super Admin | `admin@ecp.gov.in` | `Admin@12345` |
| Senior Officer | `senior@ecp.gov.in` | `Senior@12345` |
| Supervisory Officer | `supervisor@ecp.gov.in` | `Super@12345` |
| Check Post Officer | `officer@ecp.gov.in` | `Officer@12345` |

The sign-in screen also lists all four and fills the form when you click one.

The live instance runs on a free host, so the first request after a quiet spell can take up to a
minute while it wakes. After that it is responsive. Everything below is for running the project
yourself.

A GIS-enabled command system for election-period check posts in Shivamogga district, built for the
Code For The District hackathon (Dec 29-30, 2026).

> **This is a demonstration build with fictional data only.** Nothing here is connected to any
> government, police, RTO or election database. Every vehicle, person, document number and incident
> in the seed data is invented.

---

## 1. What it does

| Module | What an officer can do |
| --- | --- |
| GIS check post map | Leaflet map centred on Shivamogga with the district outline and all seven taluk boundaries drawn over the basemap, markers coloured by operational status, popups with station, officer, inspection and violation counts, filters by status / station / jurisdiction, PostGIS radius search, create and update check posts, double-tap (or the *Fit district* button) to frame the whole district |
| Vehicle inspection | Multi-section form (check post, vehicle, driver, passengers, documents, cash and goods, remarks), server-generated reference number and timestamp, search by registration number or reference, per-vehicle history, edit by permission |
| Driver, passenger and document verification | Licence and identity capture, document types RC / insurance / licence / permit / pollution, statuses pending / verified / expired / rejected, manual verification restricted to supervisory and senior officers |
| Cash, goods and prohibited material | Records per inspection, detention states none / detained / referred / released, supervisory approval, alert raised on detention |
| Violations | Category, severity, description, assigned officer, statuses reported / under review / investigation / resolved / closed, linked to an inspection |
| Incidents | Reference number, linked violation, investigating officer, remarks, actions taken, status history, closure date |
| Evidence | Upload vehicle photos, documents and incident evidence, MIME and size validation, files served only through an authenticated endpoint (never a public URL) |
| Live monitoring | WebSocket feed of new inspections, violations, incidents, document verifications, detentions and check post status changes, with automatic reconnect and backoff |
| Dashboard and analytics | Counts computed from the database, Recharts trend / comparison / category / status charts, filters for today, 7 days, 30 days and a custom range, plus check post and station, CSV export |
| Administration | Users, police stations, audit log |

Everything is enforced on the API. The frontend hides buttons it knows a role cannot use, but every
write is re-checked server-side.

## 2. Stack

- **Frontend**: React 18, Vite 5, JavaScript, Tailwind CSS, React Router 6, Axios, Lucide React,
  Recharts, Leaflet + React-Leaflet with OpenStreetMap tiles
- **Backend**: FastAPI, SQLAlchemy 2 (typed ORM), Pydantic v2, JWT (python-jose), passlib + bcrypt,
  WebSockets, Alembic
- **Database**: PostgreSQL 16 with PostGIS 3.4 (spatial index on check post geometry)
- **Runtime**: Docker and Docker Compose (nginx serves the built frontend and proxies `/api`)

### Design system

The interface follows the district's liquid-glass design language:

- **Canvas**: deep navy `#070a11` with four soft radial ambient washes; panels are frosted glass
  (`backdrop-filter: blur + saturate`) with hairline white borders and inset top highlights.
- **Type**: Plus Jakarta Sans for headings, DM Sans for body copy, JetBrains Mono for reference
  numbers and identifiers, Noto Sans Kannada available for Kannada labels.
- **Accent**: a single blue `#3b82f6` for primary actions, with sky, emerald, amber and rose used
  only as semantic status colours. Status is shown as a coloured dot plus text, not a heavy pill.
- **Shell**: grouped sidebar (Overview, Operations, Record Management, Monitoring, Administration)
  that collapses to an icon rail, a glass top bar with breadcrumbs, theme switch, notifications and
  a primary action, and the official Government of Karnataka and Karnataka State Police emblems on
  a light frosted plate.
- **Theme**: dark by default, with a full light "frosted daylight" variant driven by an `html.light`
  class, toggled in the top bar and remembered in `localStorage`.
- **Map**: Leaflet with OpenStreetMap raster tiles, softened into the dark shell with a CSS filter in
  dark mode and left untouched in light mode; custom dark zoom controls, popups and attribution. The
  district and taluk boundaries sit in their own pane (z-index 390) under the check post markers, so
  the markers keep their clicks and popups; each line is drawn as a black ink stroke over a soft light
  casing, which is what makes a black line readable on both the dark and the light basemap.

All of this lives in `frontend/src/index.css` (surfaces, tokens, Leaflet and theme remapping),
`frontend/src/components/ui.jsx` (panel, header, button, status, stat tile, modal, pagination) and
`frontend/src/components/Layout.jsx` (shell).

## 3. Quick start

```bash
cd election-checkpost-system
cp .env.example .env          # optional: the compose file has working defaults
docker compose up -d --build
```

That is the whole start-up. On first boot the backend container runs:

```bash
alembic upgrade head          # creates the schema (PostGIS is enabled by database/init.sql)
python -m database.seed       # accounts, police stations and check posts only
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

**The app starts empty.** A clean install has the four role accounts, the eight police
stations and the eight check posts, and nothing else: no vehicles, inspections, drivers,
passengers, documents, cash or goods records, violations, incidents, evidence or alerts.
Every count on the dashboard and in analytics is zero until records are entered through
the application.

| URL | What |
| --- | --- |
| http://localhost:8080 | Application (frontend through nginx) |
| http://localhost:8000/api/docs | Swagger UI |
| http://localhost:8000/api/redoc | ReDoc |
| http://localhost:8000/api/health | Health check |
| localhost:5432 | PostgreSQL (`ecp_user` / `ecp_password` / `election_checkpost`) |

Useful commands:

```bash
docker compose logs -f backend          # follow API logs
docker compose exec backend alembic upgrade head
docker compose exec backend python -m database.seed --force   # wipe and reseed
docker compose down                     # stop
docker compose down -v                  # stop and delete the database volume
```

### Data: the app starts empty and fills as you work

`database/seed.py` installs only the reference data the system needs: the four role
accounts, the eight police stations and the eight check posts. It creates no vehicles,
inspections, drivers, passengers, documents, cash or goods records, violations, incidents,
evidence or alerts.

Every figure in the product is an aggregate query over records that people create in the
application. Register an inspection and "vehicles inspected" goes up by one; file a
document and the pending count moves; report a violation and it appears in the open count;
close an incident and the open-incident tile drops. Nothing is seeded, synthesised or
preloaded, and there is no sample-data loader.

If you want the screens populated, use the application: sign in as the check post officer
and register inspections, then sign in as the supervisor and verify, approve and escalate.
That is also the honest way to demonstrate it, because the numbers move as you work.

### Demo accounts

| Role | Email | Password | Scope |
| --- | --- | --- | --- |
| Super Admin | `admin@ecp.gov.in` | `Admin@12345` | Everything: users, stations, check posts, audit log |
| Senior Officer | `senior@ecp.gov.in` | `Senior@12345` | All check posts, district map, all inspections, violations, incidents, analytics |
| Supervisory Officer | `supervisor@ecp.gov.in` | `Super@12345` | Check posts of Shivamogga Town station, document verification, approvals, incident assignment |
| Check Post Officer | `officer@ecp.gov.in` | `Officer@12345` | Own station's check posts only: register inspections, drivers, passengers, cash records, report violations |

The login screen lists all four and fills the form when clicked.

## 4. Running without Docker (development)

Backend:

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL=postgresql+psycopg2://ecp_user:ecp_password@localhost:5432/election_checkpost
export SECRET_KEY=dev-secret
alembic upgrade head
python -m database.seed
uvicorn app.main:app --reload --port 8000
```

You need a PostGIS database for this path:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
```

Frontend:

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173, /api proxied to http://localhost:8000
npm run build      # production bundle in dist/
npm run preview    # serve the built bundle on :4173 with the same /api proxy
```

## 5. Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `POSTGRES_USER` | `ecp_user` | Database user |
| `POSTGRES_PASSWORD` | `ecp_password` | Database password |
| `POSTGRES_DB` | `election_checkpost` | Database name |
| `POSTGRES_HOST` / `POSTGRES_PORT` | `db` / `5432` | Where the API finds Postgres |
| `DATABASE_URL` | built from the values above | Full SQLAlchemy URL; overrides the parts |
| `SECRET_KEY` | demo value | JWT signing key. **Change it for anything beyond a local demo** |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `480` | Token lifetime |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:8080,http://localhost:3000` | Allowed browser origins |
| `UPLOAD_DIR` | `/app/uploads` | Where evidence files are stored |
| `MAX_UPLOAD_BYTES` | `10485760` | Upload size ceiling (10 MB) |
| `ALLOWED_UPLOAD_TYPES` | `image/jpeg,image/png,image/webp,application/pdf` | Accepted evidence MIME types |
| `VITE_API_BASE_URL` | `/api` | Frontend build-time API base |

## 6. Architecture

```
Browser ── nginx (:8080) ──┬── /            static React build
                           ├── /api/*       proxy → FastAPI (:8000)
                           └── /api/ws      proxy → FastAPI WebSocket

FastAPI ── SQLAlchemy 2 ── PostgreSQL 16 + PostGIS
        └─ in-process connection manager ── WebSocket clients (role and check post filtered)
```

- **Auth**: `POST /api/auth/login` returns a JWT carrying the user id, role and a `token_version`.
  Every request re-loads the user, checks `is_active` and compares `token_version`, so
  `POST /api/auth/logout-all` (or a password change) invalidates every issued token immediately.
- **Scoping**: `visible_checkpost_ids()` returns `None` for district-wide roles and a list for
  supervisory and check post officers. Every list, read and write applies it, so an officer cannot
  read another station's inspections even by guessing an id.
- **Realtime**: `app/websocket/manager.py` keeps authenticated sockets with their role and visible
  check posts. Request handlers publish through `manager.publish()`, which schedules the fan-out on
  the server event loop with `asyncio.run_coroutine_threadsafe` (handlers are sync). Events carry
  real payloads from the write that just happened; nothing is simulated.
- **Evidence**: files are written under `UPLOAD_DIR` with a random UUID name; the download endpoint
  re-checks authentication, role scope and ownership before streaming the file. There is no static
  mount for uploads.
- **Audit**: `log_action()` writes actor, action, entity, JSON details and client IP for logins,
  logouts, creates, updates, verifications, approvals, uploads and deletions. The audit log is
  readable by the super admin only.

### Folder structure

```
election-checkpost-system/
├── docker-compose.yml
├── .env.example
├── database/init.sql                 # CREATE EXTENSION postgis (runs once on first boot)
├── backend/
│   ├── app/
│   │   ├── api/                      # auth, users, stations, checkposts, vehicles, inspections,
│   │   │                             # people, documents, cash_goods, violations, incidents,
│   │   │                             # evidence, dashboard, alerts, audit, ws, router
│   │   ├── core/                     # config, security (JWT/bcrypt), deps (role guards)
│   │   ├── database/session.py       # engine, SessionLocal, Base, get_db
│   │   ├── models/models.py          # all 16 tables
│   │   ├── schemas/schemas.py        # Pydantic request/response models
│   │   ├── services/                 # audit log, notifications and activity helpers
│   │   ├── websocket/manager.py      # connection manager
│   │   └── main.py
│   ├── alembic/                      # env.py + 0001_initial_schema
│   ├── database/seed.py              # fictional Shivamogga dataset
│   ├── uploads/                      # evidence files (volume)
│   ├── requirements.txt
│   └── Dockerfile
└── frontend/
    ├── src/
    │   ├── api/client.js             # axios instance, token, websocket URL, CSV download
    │   ├── components/               # Layout (sidebar, top bar, notifications, profile), ui kit
    │   ├── context/                  # AuthContext, ToastContext
    │   ├── hooks/useSocket.js        # reconnect with exponential backoff
    │   └── pages/                    # 16 screens
    ├── nginx.conf
    └── Dockerfile
```

## 7. Database

16 tables, all with primary keys, foreign keys and indexes where they matter:

`users`, `police_stations`, `check_posts` (with `geom` `geometry(Point, 4326)` and a GiST index),
`vehicles`, `inspections`, `drivers`, `passengers`, `vehicle_documents`, `cash_goods_records`,
`violations`, `incidents`, `incident_history`, `evidence`, `alerts`, `audit_logs`,
`checkpost_activity`.

Details worth knowing:

- `check_posts.geom` is written from latitude/longitude on create and update, and is used by
  `GET /api/check-posts/nearby` through `ST_DWithin(geography(geom), geography(point), metres)`.
- Cascade rules: inspections cascade to drivers, passengers, documents, cash records and evidence;
  incidents cascade to their history; `users`, `police_stations` and `vehicles` are referenced with
  `RESTRICT` or `SET NULL` so history is not silently lost.
- Unique constraints on `users.email`, `police_stations.code`, `check_posts.code`,
  `vehicles.registration_number`, `inspections.reference_number`, `violations.reference_number`,
  `incidents.reference_number`.
- Status columns carry `CHECK` constraints, so an invalid status cannot be written even through SQL.

### Reference data and the demonstration set

`database/seed.py` installs only what the system needs to function:

- **4 accounts**, one per role (details below).
- **8 police stations**, taken from the district's published station list: Kote,
  Shivamogga Rural, Bhadravathi Rural, Holehonnur, Agumbe, Kumsi, Hosanagara and
  Shikaripura Rural. Names, office addresses and phone numbers are the ones published in
  the district helpline list and the Karnataka State Police telephone directory.
- **8 check posts**, configured at real road junctions, ghat sections, bypasses and town
  entries: Kote Road Junction and Sagar Road Junction in Shivamogga, Bhadravati Bypass,
  Holehonnur Bridge, Agumbe Ghat, Kumsi Junction, Hosanagara Entry and Shikaripura Bypass.
  Coordinates come from OpenStreetMap through the Nominatim search service, and each post
  is assigned to the real station whose area it sits in.

> **These are demonstration check posts, not official election check posts.** The system
> places configurable posts at real junctions so the map lands on genuine locations. No
> state, district or police body has designated them, and nothing in this project is
> connected to a government or police database. The UI says so in the sidebar, on the
> sign-in screen and on the GIS map.

### District and taluk boundaries (map data)

The map draws the real administrative outline of Shivamogga district and its seven taluks.

- **Source**: OpenStreetMap boundary relations, fetched through the Overpass API and converted to
  GeoJSON: district relation [2020649](https://www.openstreetmap.org/relation/2020649) (admin_level 5,
  tagged *Shimoga*), taluks 4219657 Bhadravati, 4219658 Hosanagara, 4219659 Sagara, 4219660
  Shikaripura, 4219661 Shivamogga, 4219662 Soraba, 4219663 Tirthahalli (admin_level 6).
- **Vintage**: OSM data as of 29 December 2026. The seven taluks match the district's current taluk
  list; nothing is hand-drawn or approximated by eye.
- **Licence**: ODbL 1.0, attributed on the map ("district and taluk boundaries from OSM (ODbL)").
- **Processing**: outer rings only, Douglas-Peucker simplified at 0.0008° (about 90 m) to keep the
  bundle at 49 KB, stored as `frontend/src/assets/geo/shivamogga-boundaries.json` and drawn by
  `BoundaryLayer` in `frontend/src/pages/GisMap.jsx`.
- **Interaction**: double-click (desktop) or double-tap (touch) frames the whole district; the
  *Fit district* button does the same. The boundary pane is `pointer-events: none`, so the lines never
  swallow a marker click.

## 8. API surface (41 routes + WebSocket)

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/login`, `POST /auth/token`, `GET /auth/me`, `POST /auth/logout-all`, `POST /auth/change-password` |
| Users | `GET /users`, `GET /users/officers`, `POST /users`, `PATCH /users/{id}` |
| Stations | `GET /stations`, `POST /stations`, `PATCH /stations/{id}` |
| Check posts | `GET /check-posts`, `GET /check-posts/nearby`, `GET /check-posts/{id}`, `GET /check-posts/{id}/activity`, `POST /check-posts`, `PATCH /check-posts/{id}` |
| Vehicles | `GET /vehicles`, `GET /vehicles/lookup/{registration}` |
| Inspections | `GET /inspections`, `GET /inspections/{id}`, `GET /inspections/{id}/history`, `POST /inspections`, `PATCH /inspections/{id}` |
| People | `GET /people/drivers`, `GET /people/passengers` |
| Documents | `GET /documents`, `POST /documents/inspection/{id}`, `PATCH /documents/{id}/verify` |
| Cash and goods | `GET /cash-goods`, `POST /cash-goods/inspection/{id}`, `PATCH /cash-goods/{id}/approval`, `PATCH /cash-goods/{id}/detention` |
| Violations | `GET /violations`, `GET /violations/{id}`, `POST /violations`, `PATCH /violations/{id}` |
| Incidents | `GET /incidents`, `GET /incidents/{id}`, `POST /incidents`, `PATCH /incidents/{id}` |
| Evidence | `GET /evidence`, `POST /evidence`, `GET /evidence/{id}/file`, `DELETE /evidence/{id}` |
| Dashboard | `GET /dashboard/summary`, `GET /dashboard/analytics`, `GET /dashboard/export.csv`, `GET /dashboard/live` |
| Notifications | `GET /alerts`, `PATCH /alerts/{id}/read`, `POST /alerts/read-all` |
| Audit | `GET /audit-logs` (super admin) |
| Realtime | `WS /api/ws?token=<jwt>` |

Full request and response schemas are in Swagger at `/api/docs`.

## 9. Verification status (honest)

What was actually run while building this:

- `python -c "from app.main import app"` and OpenAPI generation: **41 routes, 16 tables** compile.
- The SQLAlchemy metadata produces valid DDL for PostgreSQL (checked with a mock engine), including
  the GiST spatial index on `check_posts.geom`.
- A clean install was checked to confirm the empty start: 4 users, 8 stations and 8 check posts,
  with zero vehicles, inspections, violations, incidents, documents, cash records and alerts,
  and a dashboard reading zero in every tile.
- A 49-check API smoke suite was run against the FastAPI app with SQLite standing in for Postgres
  (the PostGIS geometry column stubbed as text, since no PostGIS server was available here). It
  covered: login and rejected passwords, `/auth/me`, all four roles, role and check-post scoping on
  create and read, inspection creation with nested drivers / passengers / documents / cash records,
  reference number generation, search by registration, document verification permission (403 for a
  check post officer, 200 for a supervisor), cash approval, violation report and status rules,
  incident creation and closure with history, dashboard summary / analytics / live / CSV, alerts by
  role, audit log permission, evidence upload with MIME rejection, authenticated download, and
  `logout-all` invalidating an old token. **All 49 passed.**
- `npm run build` builds the frontend (Vite 5) with no errors.
- All 16 screens were rendered in headless Chrome against that API with zero JavaScript errors, and
  the screenshots were inspected visually (layout, tables, charts, map tiles, form sections).

What was **not** run, and cannot be claimed:

- `docker compose up` was never executed in the build environment. Docker and a PostGIS server were
  not available, so the compose file, the Dockerfiles and the Alembic migration are written and
  reviewed but not executed end to end.
- The PostGIS-only endpoint `GET /check-posts/nearby` was not executed (it needs `ST_DWithin` on a
  real PostGIS database). The query is standard PostGIS and the geometry is indexed.
- No load, penetration or accessibility testing.

## 10. Known limits and what is deliberately not built

- OCR (vehicle number / document scanning), duplicate-vehicle detection and unusual-activity
  detection are **not implemented**. They were optional in the brief and were left out so the core
  path works end to end. No AI component asserts a violation anywhere; every violation is written by
  an officer and reviewed by a supervisor.
- Evidence is stored on the container volume. For production you would move it to object storage and
  add virus scanning.
- Tokens are held in `localStorage`. For production prefer an httpOnly cookie with CSRF protection.
- Rate limiting, password reset by email and MFA are not included.
- The audit log is append-only from the API, but a database administrator can still edit it.
- Demo seed images referenced by the evidence rows are placeholders; no files are written for them.

## 11. Demo script for the judges (3 minutes)

1. Sign in as **Check Post Officer**, open *Vehicle Inspection* → *New inspection*, fill the check
   post, a registration number, a driver and one cash record, save. Note the generated reference
   number and the toast.
2. Open *Live Monitoring* in a second tab (or as **Senior Officer**) and watch the new inspection
   arrive over the WebSocket while you register another one.
3. As **Supervisory Officer**, open *Document Verification*, verify a pending document, then approve
   the detained cash record in *Cash & Goods*.
4. As **Check Post Officer**, try to resolve a violation: the API refuses with a 403 (the UI shows
   the error). As **Supervisory Officer**, move it to *under review* and open an incident.
5. Open *GIS Map*, filter by status and run a nearby search; then *Reports & Analytics*, switch the
   range, and export the CSV.
6. Sign in as **Super Admin** and show *Administration*: users, stations and the audit log with every
   action from the demo.

## 12. Credits

Built for Code For The District (PES Campus Shivamogga, Dec 29-30, 2026), team Brogrammers.
All geography is real; all operational data is fictional.
