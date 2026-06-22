from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.routers.auth import get_current_user, User
from datetime import datetime

router = APIRouter()

@router.get("/daily-briefing")
async def daily_briefing(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    return {
        "generated_at": datetime.now().isoformat(),
        "title": f"CM Daily Governance Briefing — {datetime.now().strftime('%B %d, %Y')}",
        "summary": "City health at 71.4/100 (Yellow). 187 active complaints across 50 wards. 3 critical root cause chains detected. DJB performance requires immediate review.",
        "sections": [
            {"title": "Active Alerts", "items": ["Shahdara drainage — 82% flood risk", "Laxmi Nagar cascade failure — DJB+PWD joint action needed", "47 SLA breaches outstanding"]},
            {"title": "Department Performance", "items": ["DJB: 58/100 (Critical)", "PWD: 72/100 (Watch)", "DESU: 88/100 (Good)"]},
            {"title": "PRAHARI Predictions", "items": ["East Delhi: +30% water complaints in 5 days", "Shahdara: Drainage critical before monsoon"]},
        ]
    }
