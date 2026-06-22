from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.models.models import User, UserRole
from app.routers.auth import get_current_user

router = APIRouter()

@router.get("")
async def list_officers(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(User).where(User.role == UserRole.FIELD_OFFICER).limit(100))
    officers = result.scalars().all()
    return [{"id": o.id, "full_name": o.full_name, "email": o.email, "phone": o.phone,
             "department_id": o.department_id, "ward_id": o.ward_id} for o in officers]
