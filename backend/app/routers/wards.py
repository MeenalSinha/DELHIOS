"""Wards Router"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from app.core.database import get_db
from app.models.models import Ward, Complaint, ComplaintStatus
from app.routers.auth import get_current_user, User

router = APIRouter()


@router.get("")
async def list_wards(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Ward).order_by(Ward.ward_number))
    wards = result.scalars().all()
    return [_format_ward(w) for w in wards]


@router.get("/map-data")
async def wards_map_data(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Ward data optimized for map rendering"""
    result = await db.execute(select(Ward).order_by(Ward.health_score.asc()))
    wards = result.scalars().all()

    # Get complaint counts per ward
    count_result = await db.execute(
        select(Complaint.ward_id, func.count(Complaint.id).label("total"),
               func.count(Complaint.id).filter(
                   Complaint.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.ASSIGNED])
               ).label("active"))
        .group_by(Complaint.ward_id)
    )
    counts = {r.ward_id: {"total": r.total, "active": r.active} for r in count_result.all()}

    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [w.longitude, w.latitude]},
                "properties": {
                    **_format_ward(w),
                    "complaint_count": counts.get(w.id, {}).get("total", 0),
                    "active_complaints": counts.get(w.id, {}).get("active", 0),
                }
            }
            for w in wards
        ]
    }


@router.get("/{ward_id}")
async def get_ward(ward_id: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Ward).where(Ward.id == ward_id))
    ward = result.scalar_one_or_none()
    if not ward:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Ward not found")
    return _format_ward(ward)


def _format_ward(w: Ward) -> dict:
    return {
        "id": w.id,
        "ward_number": w.ward_number,
        "name": w.name,
        "district": w.district,
        "zone": w.zone,
        "latitude": w.latitude,
        "longitude": w.longitude,
        "population": w.population,
        "area_sqkm": w.area_sqkm,
        "health_score": w.health_score,
        "water_score": w.water_score,
        "electricity_score": w.electricity_score,
        "roads_score": w.roads_score,
        "sanitation_score": w.sanitation_score,
        "traffic_score": w.traffic_score,
        "risk_level": w.risk_level,
    }
