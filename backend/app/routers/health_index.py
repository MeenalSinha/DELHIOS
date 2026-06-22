from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.models.models import Ward
from app.routers.auth import get_current_user, User

router = APIRouter()

@router.get("")
async def get_health_index(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Ward).order_by(Ward.health_score.asc()))
    wards = result.scalars().all()
    return [{"id": w.id, "name": w.name, "district": w.district, "health_score": w.health_score,
             "water_score": w.water_score, "electricity_score": w.electricity_score,
             "roads_score": w.roads_score, "sanitation_score": w.sanitation_score,
             "traffic_score": w.traffic_score, "risk_level": w.risk_level} for w in wards]
