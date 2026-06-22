# DELHIOS — AI-Powered Self-Healing Governance Operating System

Chief Minister's Office of Delhi | Production MVP

---

## What This Is

DELHIOS transforms governance from reactive to predictive. Rather than tracking complaints, it predicts failures before they happen, diagnoses root causes across departments, and generates actionable intelligence for the CM's office.

**Core Modules:**
- **DelhiOS** — Governance Operating System (unified command center)
- **CivicDNA** — AI Root Cause Engine (connects seemingly unrelated complaints to discover underlying infrastructure failures)
- **DRISHTI** — GIS Spatial Intelligence (live Delhi map with hotspot prediction)
- **PRAHARI** — Predictive Engine (time-series forecasting of future civic failures)

---

## Quick Start

### Prerequisites
- Node.js 20+
- Python 3.11+
- Docker & Docker Compose
- PostgreSQL 15+
- Redis 7+

### 1. Clone and Setup

```bash
git clone <repo>
cd delhios
cp .env.example .env
# Fill in your API keys
```

### 2. Start Infrastructure

```bash
docker-compose up -d postgres redis neo4j
```

### 3. Backend

```bash
cd backend
pip install -r requirements.txt
alembic revision --autogenerate -m "initial schema"
alembic upgrade head
python -m app.seed  # Seeds 500 complaints, 100 officers, 50 wards
uvicorn app.main:app --reload --port 8000
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

---

## Architecture

```
delhios/
├── frontend/          # Next.js 15 + React 19 + TypeScript
├── backend/           # FastAPI + Python 3.11
├── docker-compose.yml # PostgreSQL + Redis + Neo4j
├── .env.example       # All required environment variables
└── docs/              # Architecture diagrams + API docs
```

---

## Environment Variables

See `.env.example` for all required variables:

| Variable | Description | Status |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API base URL | Required |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Mapbox GL JS public token | Required for live map; page degrades gracefully without it |
| `ANTHROPIC_API_KEY` | Claude API for AI Copilot | Live and wired — falls back to realistic canned governance responses if unset |
| `DATABASE_URL` | PostgreSQL connection string (must use `postgresql+asyncpg://` scheme) | Required |
| `REDIS_URL` | Redis connection string | Required for Celery workers; API itself runs without it |
| `NEO4J_URL` | Neo4j graph database for CivicDNA | Optional — root cause chains are stored as JSON in Postgres and serve the API by default; setting this mirrors the graph into Neo4j for native Cypher traversal queries, with automatic fallback if unreachable |
| `CLERK_SECRET_KEY` | Authentication (if integrating Clerk in place of the built-in JWT auth) | Optional — the project ships with working email/password JWT auth out of the box |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk public key | Optional, same as above |
| `CLOUDINARY_URL` | File/media storage | Not yet wired — the complaint form's photo/video attach buttons currently simulate the upload URL for demo purposes; swap in real Cloudinary calls in `complaints/new/page.tsx` to go live |
| `GEMINI_API_KEY` | Reserved — not currently used | PRAHARI forecasting now runs live on linear trend regression over real complaint history (`app/ml/prediction_engine.py`), no external API needed. This key is reserved if you want to swap in an LLM-based forecaster later. |

---

## User Roles

| Role | Access |
|---|---|
| Citizen | Submit complaints, track status |
| Field Officer | View assignments, update status |
| Department Head | Department analytics, escalations |
| CM Office | Full command center access |

**Demo credentials (seeded):**
- CM: `cm@delhi.gov.in` / `demo123`
- Dept Head: `head@pwd.delhi.gov.in` / `demo123`
- Officer: `officer1@delhi.gov.in` / `demo123`
- Citizen: `citizen@gmail.com` / `demo123`

---

## Tech Stack

**Frontend:** Next.js 15, React 19, TypeScript, TailwindCSS, Framer Motion, ECharts, Mapbox GL JS

**Backend:** FastAPI, SQLAlchemy, Alembic, Celery, Redis

**AI Layer:**
- Anthropic Claude — AI Governance Copilot, live via direct API calls, with city data injected into context
- PRAHARI forecasting — live linear trend regression over real complaint history per ward/category (`app/ml/prediction_engine.py`); fully explainable, no black-box model, confidence scores computed from actual data volume and fit quality
- CivicDNA root cause correlation — live rule-based spatial-temporal-categorical clustering over real complaints (`app/ml/root_cause_engine.py`), using an inspectable category-coupling table rather than a learned model
- Duplicate detection — live Jaccard word-overlap similarity on same-ward, same-category, recent complaints (`app/ml/duplicate_detection.py`)

Every AI-labeled result in the API response includes a `detection_method` or `model_version` field so live-computed results are never visually indistinguishable from the illustrative seed data shown as a fallback on a fresh, low-history database.

**Databases:** PostgreSQL (primary), Redis (cache/queues), Neo4j (root cause graph)

**Auth:** Clerk

**Storage:** Cloudinary

**Deployment:** Docker, Vercel (frontend), Railway (backend)

---

## Key Features

1. **Unified Complaint Intake** — Web form is fully functional end-to-end. WhatsApp/Voice/SMS/IVR/QR Code are represented as selectable intake channels in the UI and tagged on the resulting complaint record, but do not yet have live channel integrations (no Twilio webhook, no real speech-to-text) — see "Known Gaps" below
2. **DRISHTI GIS Intelligence** — Live Delhi map with 50 wards, real complaint hotspots, category/layer filters
3. **PRAHARI Predictive Engine** — Live linear trend regression computed from real complaint history per ward/category, with illustrative-seed fallback clearly labeled when history is thin
4. **CivicDNA Root Cause** — Live rule-based correlation engine scanning real complaints for spatial-temporal-categorical clustering, with illustrative-seed fallback clearly labeled
5. **AI Governance Copilot** — Live natural language Q&A via Anthropic Claude API, with real city data injected into context; falls back to clearly-labeled canned responses if no API key is configured
6. **Duplicate Detection** — Live Jaccard word-overlap similarity flags likely duplicate complaints, with a human-readable explanation
7. **City Health Index** — Per-ward composite score across 6 dimensions
8. **Smart Escalation** — Auto-escalates on SLA breach or complaint clustering, with a real escalation log
9. **Samadhan Score** — Department performance rankings with live metrics
10. **Transparency Layer** — Citizens verify complaint closure; departments cannot fake resolutions
11. **Reporting Center** — Auto-generated daily briefing with live CSV export; PDF/Excel rendering not yet implemented

## Known Gaps (Honestly Disclosed)

This project does not claim to be production-deployable. These gaps are intentionally documented rather than hidden:

- **Multi-channel intake**: WhatsApp/SMS/IVR/voice are UI affordances (channel selector + tagging), not live integrations. Wiring a real Twilio webhook for inbound SMS is the most realistic next step.
- **Voice transcription**: the "record voice note" flow in the complaint form simulates a transcription client-side rather than calling a real speech-to-text API.
- **PDF/Excel export**: only CSV export is real; PDF/Excel buttons were removed rather than shipped as non-functional decoration.
- **Accessibility**: no ARIA audit, no keyboard-navigation verification, no contrast audit has been performed.
- **Full multilingual UI**: the language preference is genuinely saved per-user and the AI Copilot honors it when a live API key is configured; the rest of the interface strings are English-only (no i18n library wired in yet).
- **Calibration**: PRAHARI/CivicDNA thresholds were tuned against this project's own seeded data during development, not validated against real historical Delhi complaint records.

---

## Deployment

### Vercel (Frontend)
```bash
cd frontend
vercel --prod
```

### Railway (Backend)
```bash
cd backend
railway up
```

### Full Docker
```bash
docker-compose up --build
```
