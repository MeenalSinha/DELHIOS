# DELHIOS — Folder Structure

```
delhios/
│
├── README.md                          Quick start, demo credentials, deployment
├── docker-compose.yml                  Full stack: Postgres, Redis, Neo4j, backend, frontend, celery
├── .env.example                        All environment variables (copy to .env)
├── .gitignore
│
├── docs/
│   ├── ARCHITECTURE.md                 System diagram, module responsibilities, data flow
│   ├── API.md                          Full REST endpoint reference
│   └── FOLDER_STRUCTURE.md             This file
│
├── backend/                            FastAPI application
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── alembic.ini                     Migration config
│   ├── alembic/
│   │   ├── env.py
│   │   ├── script.py.mako
│   │   └── versions/                   Migration files generated here
│   │
│   ├── app/
│   │   ├── main.py                     FastAPI app entry point, router registration
│   │   ├── seed.py                     Mock data generator (50 wards, 500 complaints, 100 officers)
│   │   │
│   │   ├── core/
│   │   │   ├── config.py               Settings (env vars via Pydantic)
│   │   │   ├── database.py             Async SQLAlchemy engine/session
│   │   │   └── security.py             Password hashing (bcrypt directly, avoids passlib/bcrypt version conflict)
│   │   │
│   │   ├── models/
│   │   │   └── models.py               All SQLAlchemy ORM models (User, Ward, Complaint, etc.)
│   │   │
│   │   ├── routers/                    One file per API resource
│   │   │   ├── auth.py                 Login, JWT, get_current_user dependency
│   │   │   ├── complaints.py           CRUD + stats + map GeoJSON
│   │   │   ├── wards.py                Ward data + map GeoJSON
│   │   │   ├── departments.py          Department list + Samadhan scores
│   │   │   ├── officers.py             Field officer directory
│   │   │   ├── predictions.py          PRAHARI predictive engine endpoints
│   │   │   ├── root_cause.py           CivicDNA root cause chains
│   │   │   ├── analytics.py            Trends, heatmap, city health
│   │   │   ├── copilot.py              AI Governance Copilot (Claude integration)
│   │   │   ├── reports.py              Daily briefing generator
│   │   │   ├── notifications.py        Notification log
│   │   │   ├── citizens.py             Citizen directory
│   │   │   ├── health_index.py         City Health Index per ward
│   │   │   ├── escalations.py          Escalation log
│   │   │   └── resources.py            Resource allocation (fleet/personnel)
│   │   │
│   │   ├── services/
│   │   │   └── graph_service.py        Neo4j mirroring for CivicDNA graphs (optional, auto-fallback to Postgres JSON)
│   │   └── ml/
│   │       ├── root_cause_engine.py    CivicDNA — live rule-based correlation engine (explicit category-coupling table, not a black box)
│   │       ├── prediction_engine.py    PRAHARI — live linear trend regression over real complaint history, hand-implemented OLS
│   │       └── duplicate_detection.py  Live Jaccard word-overlap duplicate detection (no embedding model needed for this scope)
│   │
│   └── tests/                          (Pytest suite — extend as needed)
│
└── frontend/                           Next.js 15 application
    ├── Dockerfile
    ├── package.json
    ├── next.config.js
    ├── tailwind.config.js              DELHIOS design tokens (ink/ash/signal palette)
    ├── tsconfig.json
    ├── postcss.config.js
    ├── .eslintrc.json
    ├── next-env.d.ts
    ├── .env.local.example
    │
    ├── public/
    │   └── robots.txt
    │
    └── src/
        ├── app/                       Next.js App Router — one folder per route
        │   ├── layout.tsx             Root layout (fonts, toaster)
        │   ├── globals.css            Design system: colors, components, utilities
        │   ├── page.tsx                Root redirect (login or dashboard)
        │   ├── login/page.tsx          Auth screen (forge-inspired dark/yellow design)
        │   ├── overview/page.tsx       Role-aware dashboard — renders one of 4 distinct views (CM command center, Department Head queue, Field Officer assignments, Citizen tracker) based on logged-in role
        │   ├── map/page.tsx            DRISHTI live Delhi map
        │   ├── complaints/page.tsx     Complaint Center — table + detail panel + functional search
        │   ├── complaints/new/page.tsx Citizen complaint submission form (Feature 1: web/WhatsApp/voice/SMS/IVR/QR intake)
        │   ├── escalations/page.tsx    Smart Escalation Engine tracker (Feature 7)
        │   ├── notifications/page.tsx  Multi-channel notification log (Feature 13)
        │   ├── predictions/page.tsx    PRAHARI predictive cards
        │   ├── root-cause/page.tsx     CivicDNA — evidence chain + dependency graph
        │   ├── departments/page.tsx    Samadhan Score rankings
        │   ├── resources/page.tsx      Resource allocation dashboard
        │   ├── reports/page.tsx        Reporting Center
        │   ├── copilot/page.tsx        AI Copilot chat interface
        │   ├── citizens/page.tsx       Citizen Engagement / Transparency Layer
        │   └── settings/page.tsx       Account settings
        │
        ├── components/
        │   ├── layout/
        │   │   ├── Sidebar.tsx         Left nav (11 sections)
        │   │   ├── Topbar.tsx          Search, alerts, city health score, profile
        │   │   └── DashboardShell.tsx  Auth guard + layout wrapper; accepts optional allowedRoles prop that redirects unauthorized roles to /overview
        │   │
        │   ├── ui/
        │   │   ├── PageHeader.tsx      Numbered section header (forge-style)
        │   │   ├── StatCard.tsx        Big-number stat block
        │   │   └── Badges.tsx          Status/Severity/Category/Risk badges
        │   │
        │   ├── charts/
        │   │   └── Chart.tsx           ECharts wrapper with DELHIOS theme
        │   │
        │   ├── map/
        │   │   └── DrishtiMap.tsx      Mapbox GL component
        │   │
        │   └── ai/                     (Reserved for future copilot widgets)
        │
        ├── lib/
        │   ├── api.ts                  Axios client + all API functions
        │   └── utils.ts                cn(), formatters, color helpers
        │
        ├── store/
        │   └── auth.ts                 Zustand auth store (login/logout/hydrate)
        │
        ├── types/
        │   └── index.ts                TypeScript interfaces + label maps
        │
        └── hooks/                      (Reserved for custom hooks)
```

## Notes

- **Backend ↔ Frontend connection**: The frontend's `lib/api.ts` points to `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`), and every page calls typed functions from this file — never raw fetch calls. The backend's CORS middleware in `main.py` allows the frontend origin from `CORS_ORIGINS`.
- **Auth flow**: JWT issued by `/auth/login`, stored in both a cookie and `localStorage`, attached automatically by an axios interceptor, and validated by the `get_current_user` FastAPI dependency on every protected route.
- **Mock data**: Run `python -m app.seed` once after migrations to populate 50 wards, 500 complaints, 10 departments, 100 officers, predictions, root cause chains, and 90 days of historical metrics.
