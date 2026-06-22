from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.models.models import User, UserRole
from app.routers.auth import get_current_user

router = APIRouter()

@router.get("")
async def list_citizens(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(User).where(User.role == UserRole.CITIZEN).limit(50))
    citizens = result.scalars().all()
    return [{"id": c.id, "full_name": c.full_name, "email": c.email, "ward_id": c.ward_id} for c in citizens]
