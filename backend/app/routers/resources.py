from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.routers.auth import get_current_user, User

router = APIRouter()

@router.get("")
async def list_resources(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    return {
        "departments": [
            {"name": "DJB", "vehicles": 45, "personnel": 320, "equipment_units": 128, "utilization": 0.78},
            {"name": "PWD", "vehicles": 62, "personnel": 450, "equipment_units": 89, "utilization": 0.65},
            {"name": "MCD", "vehicles": 38, "personnel": 890, "equipment_units": 210, "utilization": 0.82},
            {"name": "DESU", "vehicles": 29, "personnel": 280, "equipment_units": 340, "utilization": 0.71},
        ]
    }
