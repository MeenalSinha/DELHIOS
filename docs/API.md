# DELHIOS API Reference

Base URL: `http://localhost:8000/api/v1`

Full interactive docs available at `/api/docs` (Swagger UI) when the backend is running.

## Authentication

```
POST /auth/login
Content-Type: application/x-www-form-urlencoded
Body: username=<email>&password=<password>

Response: { access_token, token_type, user }
```

All subsequent requests require: `Authorization: Bearer <access_token>`

```
GET /auth/me
```

## Complaints

```
GET    /complaints                  # List (paginated, filterable)
POST   /complaints                  # Create
GET    /complaints/{id}             # Get one
PATCH  /complaints/{id}             # Update status/resolution
GET    /complaints/stats            # Dashboard aggregate stats
GET    /complaints/map              # GeoJSON for map rendering
```

Query params for list: `page, limit, status, category, ward_id, severity, search, days`
`search` matches against title, description, complaint_number, and address (case-insensitive).

## Wards

```
GET /wards                  # All 50 wards
GET /wards/map-data          # GeoJSON with complaint counts
GET /wards/{id}              # Single ward detail
```

## Departments

```
GET /departments             # All 10 departments with Samadhan Score
```

## Predictions (PRAHARI)

```
GET /predictions             # All active predictions
GET /predictions/high-risk   # Top 10 highest probability alerts
```

## Root Cause (CivicDNA)

```
GET /root-cause                       # Active root cause chains with evidence + graph
GET /root-cause/by-ward/{ward_name}   # Graph traversal — chains connected to a ward.
                                       # Uses Neo4j if configured/reachable, otherwise
                                       # falls back to scanning Postgres JSON.
```

## Analytics

```
GET /analytics/trends         # Time-series (days param)
GET /analytics/heatmap        # Lat/lng/weight points
GET /analytics/city-health    # Aggregate health index
```

## AI Copilot

```
POST /copilot/chat                  # { message, history } -> { reply }
GET  /copilot/suggested-queries     # Example prompts
```

## Reports

```
GET /reports/daily-briefing    # Auto-generated CM briefing
```

## Health Index

```
GET /health-index              # Per-ward composite scores
```

## Resources

```
GET /resources                 # Fleet/personnel allocation by department
```

## Officers / Citizens / Notifications / Escalations

```
GET /officers           # Field officer directory
GET /citizens           # Citizen directory
GET /notifications      # Current user's notifications only (WhatsApp/SMS/Email/Push log)
GET /escalations        # All escalation events with trigger reason and resolution state
```

## Frontend pages calling these endpoints

- `/complaints/new` — citizen complaint submission form (Feature 1: multi-channel intake)
- `/escalations` — Smart Escalation Engine tracker (Feature 7)
- `/notifications` — notification log viewer (Feature 13)

## Role-based access notes

`GET /complaints` is automatically scoped server-side by role:
- `citizen` → only their own complaints
- `field_officer` → only complaints assigned to them
- `department_head` → only their department's complaints
- `cm_office` / `admin` → all complaints

The frontend additionally hides and route-guards CM/department-only pages (Department Performance, Resource Allocation, Reports, Citizen Engagement) for citizen and field officer roles — see `allowedRoles` prop on `DashboardShell`.
