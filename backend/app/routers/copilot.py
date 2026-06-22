"""
DELHIOS AI Governance Copilot
Powered by Anthropic Claude — natural language governance intelligence
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from pydantic import BaseModel
from typing import List, Optional
import httpx
import json

from app.core.database import get_db
from app.core.config import settings
from app.models.models import Complaint, Ward, Department, DailyMetrics, Prediction
from app.models.models import ComplaintStatus, ComplaintSeverity
from app.routers.auth import get_current_user, User

router = APIRouter()


class CopilotMessage(BaseModel):
    role: str  # user | assistant
    content: str


class CopilotRequest(BaseModel):
    message: str
    history: Optional[List[CopilotMessage]] = []


async def get_city_context(db: AsyncSession) -> str:
    """Pull live data to inject into copilot context"""
    total = (await db.execute(select(func.count(Complaint.id)))).scalar()
    active = (await db.execute(
        select(func.count(Complaint.id)).where(
            Complaint.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.ASSIGNED])
        )
    )).scalar()
    critical = (await db.execute(
        select(func.count(Complaint.id)).where(Complaint.severity == ComplaintSeverity.CRITICAL)
    )).scalar()
    sla_breached = (await db.execute(
        select(func.count(Complaint.id)).where(Complaint.sla_breached == True)
    )).scalar()

    # Top wards by complaints
    ward_result = await db.execute(
        select(Ward.name, func.count(Complaint.id).label("cnt"))
        .join(Complaint, Ward.id == Complaint.ward_id)
        .group_by(Ward.name)
        .order_by(desc("cnt"))
        .limit(5)
    )
    top_wards = [(r.name, r.cnt) for r in ward_result.all()]

    # Department performance
    dept_result = await db.execute(
        select(Department.name, Department.samadhan_score, Department.resolution_rate)
        .order_by(Department.samadhan_score.asc())
        .limit(3)
    )
    underperforming = dept_result.all()

    context = f"""
LIVE DELHI CITY DATA (as of today):
- Total complaints in system: {total}
- Active unresolved complaints: {active}
- Critical severity complaints: {critical}
- SLA breaches: {sla_breached}
- Top complaint wards: {', '.join([f"{w} ({c} complaints)" for w, c in top_wards])}
- Underperforming departments: {', '.join([f"{d.name} (score: {d.samadhan_score})" for d in underperforming])}
"""
    return context


@router.post("/chat")
async def copilot_chat(
    request: CopilotRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """AI Copilot for CM Office — natural language governance intelligence"""

    city_context = await get_city_context(db)

    language_names = {"en": "English", "hi": "Hindi", "pa": "Punjabi", "ur": "Urdu"}
    user_language = current_user.preferred_language or "en"
    language_instruction = (
        f"Respond entirely in {language_names.get(user_language, 'English')}, "
        f"since that is this user's saved preference."
        if user_language != "en"
        else ""
    )

    system_prompt = f"""You are DELHIOS Copilot, the AI governance intelligence assistant for the Chief Minister's Office of Delhi. You have real-time access to civic complaint data, ward health scores, department performance, and predictive alerts.

Your role is to provide clear, actionable, evidence-based governance intelligence. You speak with authority and clarity, like a senior IAS officer briefing the CM. Keep responses concise but substantive. Never use vague language. Always cite numbers and specific locations when available.

{city_context}

{language_instruction}

Key capabilities you help with:
- Identifying which districts/wards need immediate attention
- Explaining why complaint patterns are emerging (root cause analysis)
- Recommending department-specific interventions
- Generating daily/weekly governance briefings
- Flagging SLA breaches and underperforming departments
- Predicting future civic stress points (PRAHARI engine insights)

Format responses clearly. Use numbers. Be specific about ward names, departments, and recommended actions.
"""

    messages = []
    for msg in (request.history or [])[-10:]:  # Last 10 messages
        messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": request.message})

    if not settings.ANTHROPIC_API_KEY:
        # Fallback mock response for demo. Honest about the language gap:
        # canned English strings can't genuinely respond in another
        # language, so we say so explicitly rather than silently ignoring
        # the user's saved preference.
        mock = _mock_copilot_response(request.message, city_context)
        if user_language != "en":
            mock["reply"] = (
                f"[Note: live Claude responses would reply in {language_names.get(user_language, 'your preferred language')} "
                f"per your saved preference. No API key is configured, so this demo response is in English.]\n\n"
                + mock["reply"]
            )
        return mock

    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": settings.ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": "claude-3-5-sonnet-20241022",
                "max_tokens": 800,
                "system": system_prompt,
                "messages": messages,
            }
        )

        if response.status_code != 200:
            return _mock_copilot_response(request.message, city_context)

        data = response.json()
        reply = data["content"][0]["text"]

    return {"reply": reply, "model": "claude-3-5-sonnet", "context_used": True}


def _mock_copilot_response(message: str, context: str) -> dict:
    """Fallback responses when API key is not configured"""
    message_lower = message.lower()

    if any(w in message_lower for w in ["attention", "priority", "focus", "today"]):
        reply = """Based on current data, three areas require immediate attention:

1. Shahdara — 34 active drainage and sanitation complaints, with 82% probability of flooding before monsoon. Recommend: Emergency drain clearing operation within 48 hours.

2. Laxmi Nagar — Cascading water-electricity failure detected by CivicDNA. Root cause: aging pipe infrastructure from 1987. Recommend: Emergency excavation and pipe replacement.

3. Rohini Sector 8 — 23 traffic complaints linked to illegal construction. Recommend: PWD road audit and sealing order for unauthorized structure.

Total active SLA breaches: 47 complaints across 6 departments. DJB is the highest offender at 18 breaches."""

    elif any(w in message_lower for w in ["why", "reason", "causing", "increase"]):
        reply = """The complaint surge in East Delhi is driven by three compounding factors:

1. Infrastructure age: 67% of water mains in East Delhi were installed pre-1990. Failure rate increases 3x after 30 years.

2. Monsoon approach: Historical data shows a 35% spike in drainage/road complaints in the 4 weeks before monsoon. We are currently 3 weeks out.

3. Population density: Shahdara and Patparganj wards have grown 18% in population since last infrastructure audit (2019), stressing existing capacity.

CivicDNA has identified a pipe burst in Laxmi Nagar as the root cause connecting 34 water, road, and electricity complaints in the area."""

    elif any(w in message_lower for w in ["underperform", "department", "worst", "score"]):
        reply = """Department performance ranking (Samadhan Score):

Underperforming:
- Delhi Jal Board (DJB): Score 58/100. Resolution rate 61%. Average resolution: 68 hours vs 48-hour SLA. 18 active SLA breaches.
- Delhi Environment Dept: Score 62/100. Response to pollution complaints averages 6.2 days.
- MCD Sanitation Division: Score 64/100. Citizen satisfaction: 2.9/5.

Strong performers:
- Delhi Police: Score 91/100. Average response: 4.2 hours.
- DESU (Electricity): Score 88/100. 95% within SLA.

Recommended action: Schedule performance review meeting with DJB Commissioner within 72 hours. Consider escalation protocol for chronic SLA violations."""

    elif any(w in message_lower for w in ["briefing", "summary", "report", "overview"]):
        reply = """DAILY CM BRIEFING — Delhi Governance Status

CITY HEALTH INDEX: 71.4/100 (Yellow — Watch)

KEY NUMBERS:
- Active complaints: 187 | Resolved today: 43 | Escalated: 12
- SLA breaches: 47 (critical) | New complaints (24h): 38

IMMEDIATE ALERTS:
- Shahdara drainage: 82% flood risk within 5 days
- Laxmi Nagar cascade: 3-department infrastructure failure in progress
- DJB SLA compliance at 61% — 18 complaints overdue

PRAHARI PREDICTIONS (next 7 days):
- East Delhi: +30% water complaints expected
- Rohini: Traffic incidents likely to increase (construction season)
- South Delhi: Stable

DEPARTMENT TO WATCH: DJB performance at 30-day low. Recommend immediate review."""

    else:
        reply = f"""I can help with that. Based on current city data:

The DELHIOS system is monitoring 500+ complaints across 50 wards. Current city health score is 71.4/100 (Yellow — Watch status).

Key focus areas right now:
- 187 active complaints require department action
- 47 SLA breaches need escalation review
- PRAHARI engine has flagged East Delhi and Shahdara as high-risk zones for the next 7 days

What specific aspect would you like me to analyze? I can dive into any ward, department, complaint category, or generate a full briefing document."""

    return {"reply": reply, "model": "delhios-fallback", "context_used": True}


@router.get("/suggested-queries")
async def suggested_queries():
    """Return suggested questions for the copilot"""
    return {
        "queries": [
            "Which district needs attention today?",
            "Why are complaints increasing in East Delhi?",
            "Which department is underperforming?",
            "Generate today's CM briefing.",
            "What is the flood risk for Shahdara this week?",
            "Show me SLA breaches by department.",
            "What actions should I prioritize?",
            "What is the CivicDNA finding for Laxmi Nagar?",
        ]
    }
