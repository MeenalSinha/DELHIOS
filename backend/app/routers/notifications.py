from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.models.models import Notification
from app.routers.auth import get_current_user, User

router = APIRouter()

@router.get("")
async def list_notifications(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Notification).where(Notification.user_id == current_user.id).order_by(Notification.sent_at.desc()).limit(20))
    notifs = result.scalars().all()
    return [{"id": n.id, "title": n.title, "message": n.message, "is_read": n.is_read, "sent_at": n.sent_at.isoformat()} for n in notifs]
