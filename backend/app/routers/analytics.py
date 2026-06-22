"""Analytics Router — time-series, trends, heatmaps"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from datetime import datetime, timedelta
from app.core.database import get_db
from app.models.models import Complaint, DailyMetrics, Ward, ComplaintStatus
from app.routers.auth import get_current_user, User

router = APIRouter()

@router.get("/trends")
async def get_trends(
    days: int = Query(30, ge=7, le=90),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    since = datetime.now() - timedelta(days=days)
    result = await db.execute(
        select(DailyMetrics).where(DailyMetrics.date >= since).order_by(DailyMetrics.date)
    )
    metrics = result.scalars().all()
    return [
        {
            "date": m.date.strftime("%Y-%m-%d"),
            "new_complaints": m.new_complaints,
            "resolved_complaints": m.resolved_complaints,
            "escalated_complaints": m.escalated_complaints,
            "city_health_score": m.city_health_score,
            "citizen_satisfaction_avg": m.citizen_satisfaction_avg,
            "category_breakdown": m.category_breakdown,
        }
        for m in metrics
    ]

@router.get("/heatmap")
async def get_heatmap(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(
        select(Complaint.latitude, Complaint.longitude, Complaint.severity)
        .where(Complaint.latitude != None)
        .limit(500)
    )
    rows = result.all()
    return [{"lat": r.latitude, "lng": r.longitude, "weight": {"low": 1, "medium": 2, "high": 3, "critical": 5}.get(r.severity.value, 1)} for r in rows]

@router.get("/city-health")
async def get_city_health(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Ward).order_by(Ward.health_score.asc()))
    wards = result.scalars().all()
    avg_health = sum(w.health_score for w in wards) / len(wards) if wards else 0
    return {
        "avg_health_score": round(avg_health, 1),
        "red_wards": sum(1 for w in wards if w.risk_level == "red"),
        "yellow_wards": sum(1 for w in wards if w.risk_level == "yellow"),
        "green_wards": sum(1 for w in wards if w.risk_level == "green"),
        "ward_scores": [{"name": w.name, "score": w.health_score, "risk": w.risk_level} for w in wards[:20]],
    }
