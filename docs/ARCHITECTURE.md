# DELHIOS Architecture

## System Overview

```
                          ┌─────────────────────────────┐
                          │     Citizens / Officers     │
                          │  Web · WhatsApp · Voice ·    │
                          │  SMS · IVR · QR Code         │
                          └──────────────┬───────────────┘
                                         │
                          ┌──────────────▼───────────────┐
                          │   Next.js 15 Frontend         │
                          │   (Vercel)                    │
                          │  - Role-based dashboards       │
                          │  - DRISHTI Map (Mapbox GL)     │
                          │  - ECharts visualizations      │
                          │  - AI Copilot chat UI          │
                          └──────────────┬───────────────┘
                                         │ REST + WebSocket
                          ┌──────────────▼───────────────┐
                          │   FastAPI Backend             │
                          │   (Railway / Docker)           │
                          │  - Auth (JWT)                  │
                          │  - Complaint intake & routing  │
                          │  - PRAHARI prediction engine    │
                          │  - CivicDNA root cause engine   │
                          │  - Escalation engine            │
                          │  - Notification dispatch         │
                          └──┬──────────┬──────────┬───────┘
                             │          │          │
              ┌──────────────▼──┐ ┌─────▼─────┐ ┌──▼──────────┐
              │   PostgreSQL     │ │   Redis    │ │   Neo4j      │
              │  Primary store    │ │ Cache/Queue│ │ Root cause   │
              │  (complaints,     │ │ (Celery)   │ │ graph DB     │
              │  wards, users)    │ │            │ │              │
              └───────────────────┘ └────────────┘ └──────────────┘
                             │
              ┌──────────────▼────────────────────┐
              │   AI Layer (all live)              │
              │  - Claude (Governance Copilot)      │
              │  - Linear trend regression          │
              │    (PRAHARI forecasting)            │
              │  - Rule-based correlation engine     │
              │    (CivicDNA root cause)             │
              │  - Jaccard similarity                │
              │    (duplicate detection)             │
              └─────────────────────────────────────┘
```

## Module Responsibilities

### DelhiOS (Core Governance OS)
- User and role management (Citizen, Field Officer, Dept Head, CM Office)
- Complaint lifecycle management
- Escalation engine (auto-escalate on SLA breach or clustering)
- Notification dispatch (WhatsApp, SMS, Email, Push)

### DRISHTI (GIS Spatial Intelligence)
- Mapbox GL JS-powered live Delhi map
- Ward boundary and complaint hotspot rendering
- Layer toggling (hotspots, wards, risk zones, infrastructure)
- Timeline playback for historical complaint patterns

### PRAHARI (Predictive Engine)
- Live linear trend regression computed per (ward, category) pair from actual historical complaint timestamps (`app/ml/prediction_engine.py`)
- Deliberately simple, fully explainable method (ordinary least squares, hand-implemented — no black-box model) so every forecast can be verified by inspecting the slope and R² it was derived from
- Confidence scores computed from real data volume and regression fit quality — never a fixed constant
- Forecasts below a calibrated probability/trend threshold are not surfaced; the engine omits a result rather than guessing when history is too thin
- Falls back to illustrative seeded predictions only to top up results on a fresh database with insufficient history; every result is tagged with `model_version` so live and illustrative results are never visually indistinguishable

### CivicDNA (Root Cause Engine)
- Live rule-based correlation engine that scans actual complaints for spatial-temporal-categorical clustering (`app/ml/root_cause_engine.py`)
- Uses an explicit, inspectable category-coupling table (e.g. water-roads coupling reflects that leaks undermine road sub-base) rather than a learned/black-box model — every score is traceable to real complaint IDs and a named physical/operational reason
- Evidence chain construction from real complaint records (titles, timestamps, complaint numbers — clickable through to the actual complaint)
- Dependency graph visualization (force-directed graph via ECharts)
- Recommended intervention generation, naming the actual ward, categories, and complaint count involved
- Falls back to illustrative seeded chains only when live correlation finds nothing in the current data; both are tagged with `detection_method` and shown with distinct LIVE/Reference badges in the frontend
- Dual-backend graph storage: every chain's dependency graph is stored as JSON on the Postgres row (source of truth, zero extra config needed) and is additionally mirrored into Neo4j when `NEO4J_URL` is configured, enabling native Cypher traversal queries (e.g. `/api/v1/root-cause/by-ward/{name}`). If Neo4j is unreachable, all graph endpoints transparently fall back to scanning the Postgres JSON — this is verified in `app/services/graph_service.py`.

### Duplicate Detection
- Live Jaccard word-overlap similarity (`app/ml/duplicate_detection.py`) on same-ward, same-category complaints filed within a 72-hour window
- Deliberately avoids a sentence-embedding/transformer dependency — for short, domain-constrained complaint text, word overlap is both effective and fully explainable ("71% shared significant terms" is verifiable by a human reviewer)
- Populates the `ai_duplicate_of` field on the complaint record and returns a human-readable explanation naming the matched complaint and shared terms

## Data Flow: Complaint Lifecycle

1. Citizen submits complaint (any channel) → `POST /api/v1/complaints`
2. Backend auto-categorizes, assigns department based on category
3. AI layer: duplicate detection (sentence embeddings), severity assessment, language detection
4. Complaint enters department queue → assigned to field officer
5. SLA timer starts based on department's configured SLA hours
6. If SLA breached or complaint clusters with similar reports → auto-escalation
7. Officer updates status → resolution → citizen verification required
8. Citizen rates and verifies → complaint closes (cannot be force-closed without this)

## Database Schema Summary

- `users` — all roles, linked to ward/department
- `wards` — 50 Delhi wards with health scores per category
- `departments` — 10 departments with SLA and performance metrics
- `complaints` — core complaint record with AI metadata
- `complaint_timelines` — audit trail per complaint
- `predictions` — PRAHARI engine output
- `root_cause_chains` — CivicDNA engine output
- `escalations` — escalation event log
- `notifications` — multi-channel notification log
- `daily_metrics` — pre-aggregated daily stats for fast dashboard rendering

## Security

- JWT-based auth (60 min expiry, refresh via re-login)
- Role-based access control enforced at API layer (row-level filtering)
- Citizens can only see their own complaints
- Field officers see only assigned complaints
- Department heads see only their department
- CM Office has full read access

## Scaling Considerations

- PostgreSQL indexes on `ward_id`, `status`, `category`, `created_at`, `(latitude, longitude)`
- Redis caching for dashboard aggregate stats (TTL 5 min)
- Celery workers for async notification dispatch and prediction model runs
- Neo4j for graph queries that would be expensive in relational form (root cause chains)
