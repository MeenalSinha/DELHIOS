"""Departments Router"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.core.database import get_db
from app.models.models import Department, Complaint, ComplaintStatus
from app.routers.auth import get_current_user, User

router = APIRouter()


@router.get("")
async def list_departments(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    result = await db.execute(select(Department).order_by(Department.samadhan_score.desc()))
    depts = result.scalars().all()

    # Get active complaint counts
    count_result = await db.execute(
        select(Complaint.department_id, func.count(Complaint.id).label("active"))
        .where(Complaint.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS]))
        .group_by(Complaint.department_id)
    )
    active_counts = {r.department_id: r.active for r in count_result.all()}

    return [
        {
            "id": d.id,
            "name": d.name,
            "code": d.code,
            "head_name": d.head_name,
            "contact_email": d.contact_email,
            "contact_phone": d.contact_phone,
            "categories": d.categories,
            "sla_hours": d.sla_hours,
            "samadhan_score": d.samadhan_score,
            "resolution_rate": d.resolution_rate,
            "avg_resolution_hours": d.avg_resolution_hours,
            "citizen_satisfaction": d.citizen_satisfaction,
            "active_complaints": active_counts.get(d.id, 0),
            "total_resolved": d.total_resolved,
        }
        for d in depts
    ]
