from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.models.models import Escalation
from app.routers.auth import get_current_user, User

router = APIRouter()

@router.get("")
async def list_escalations(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Escalation).order_by(Escalation.created_at.desc()).limit(50))
    esc = result.scalars().all()
    return [{"id": e.id, "complaint_id": e.complaint_id, "to_level": e.to_level.value,
             "reason": e.reason, "triggered_by": e.triggered_by, "resolved": e.resolved,
             "created_at": e.created_at.isoformat()} for e in esc]
