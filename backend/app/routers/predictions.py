"""PRAHARI Predictive Engine Router"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import Optional
from datetime import datetime, timedelta
import uuid

from app.core.database import get_db
from app.models.models import Prediction, Ward
from app.routers.auth import get_current_user, User
from app.ml.prediction_engine import generate_forecasts

router = APIRouter()


@router.get("")
async def list_predictions(
    ward_id: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = Query(50, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Returns PRAHARI forecasts computed live from actual historical complaint
    data (linear trend regression per ward/category — see
    app/ml/prediction_engine.py). If live forecasting finds no combinations
    with sufficient history, falls back to illustrative seeded predictions
    so the page is never empty on a fresh database — each result is tagged
    with model_version so the distinction is never hidden.
    """
    live_forecasts = await generate_forecasts(db)

    live_results = [
        {
            "id": f"live-{f['ward_id']}-{f['category']}-{f['horizon_days']}",
            "ward_id": f["ward_id"],
            "ward_name": f["ward_name"],
            "category": f["category"],
            "prediction_date": (datetime.now() + timedelta(days=f["horizon_days"])).isoformat(),
            "probability": f["probability"],
            "predicted_severity": f["predicted_severity"],
            "confidence_score": f["confidence_score"],
            "predicted_complaint_count": f["predicted_complaint_count"],
            "trend_direction": f["trend_direction"],
            "key_factors": f["key_factors"],
            "recommended_actions": f["recommended_actions"],
            "model_version": f["model_version"],
        }
        for f in live_forecasts
    ]

    if ward_id:
        live_results = [r for r in live_results if r["ward_id"] == ward_id]
    if category:
        live_results = [r for r in live_results if r["category"] == category]

    # Illustrative fallback — only used to top up if live forecasting
    # produced fewer results than requested (e.g. very fresh database)
    remaining = max(0, limit - len(live_results))
    seeded_results = []
    if remaining > 0:
        query = select(Prediction).where(Prediction.is_active == True).order_by(desc(Prediction.probability))
        if ward_id:
            query = query.where(Prediction.ward_id == ward_id)
        if category:
            from app.models.models import ComplaintCategory
            query = query.where(Prediction.category == ComplaintCategory(category))
        query = query.limit(remaining)

        result = await db.execute(query)
        predictions = result.scalars().all()

        ward_ids = list({p.ward_id for p in predictions})
        ward_result = await db.execute(select(Ward).where(Ward.id.in_(ward_ids)))
        ward_map = {w.id: w.name for w in ward_result.scalars().all()}

        seeded_results = [
            {
                "id": p.id,
                "ward_id": p.ward_id,
                "ward_name": ward_map.get(p.ward_id, "Unknown"),
                "category": p.category.value,
                "prediction_date": p.prediction_date.isoformat(),
                "probability": p.probability,
                "predicted_severity": p.predicted_severity,
                "confidence_score": p.confidence_score,
                "predicted_complaint_count": p.predicted_complaint_count,
                "trend_direction": p.trend_direction,
                "key_factors": p.key_factors,
                "recommended_actions": p.recommended_actions,
                "model_version": "illustrative-seed",
            }
            for p in predictions
        ]

    return (live_results + seeded_results)[:limit]


@router.get("/high-risk")
async def high_risk_predictions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Top 10 highest-risk forecasts, computed live first, topped up with illustrative seeds if needed."""
    live_forecasts = await generate_forecasts(db)
    live_high_risk = [f for f in live_forecasts if f["probability"] >= 0.7][:10]

    live_results = [
        {
            "id": f"live-{f['ward_id']}-{f['category']}-{f['horizon_days']}",
            "ward_id": f["ward_id"],
            "ward_name": f["ward_name"],
            "district": "",
            "category": f["category"],
            "probability": f["probability"],
            "predicted_severity": f["predicted_severity"],
            "days_until": f["horizon_days"],
            "recommended_actions": f["recommended_actions"],
            "model_version": f["model_version"],
        }
        for f in live_forecasts if f["probability"] >= 0.7
    ][:10]

    remaining = max(0, 10 - len(live_results))
    seeded_results = []
    if remaining > 0:
        result = await db.execute(
            select(Prediction)
            .where(Prediction.is_active == True, Prediction.probability >= 0.7)
            .order_by(desc(Prediction.probability))
            .limit(remaining)
        )
        predictions = result.scalars().all()

        ward_ids = list({p.ward_id for p in predictions})
        ward_result = await db.execute(select(Ward).where(Ward.id.in_(ward_ids)))
        ward_map = {w.id: {"name": w.name, "district": w.district} for w in ward_result.scalars().all()}

        seeded_results = [
            {
                "id": p.id,
                "ward_id": p.ward_id,
                "ward_name": ward_map.get(p.ward_id, {}).get("name", "Unknown"),
                "district": ward_map.get(p.ward_id, {}).get("district", ""),
                "category": p.category.value,
                "probability": p.probability,
                "predicted_severity": p.predicted_severity,
                "days_until": (p.prediction_date - datetime.now()).days,
                "recommended_actions": p.recommended_actions,
                "model_version": "illustrative-seed",
            }
            for p in predictions
        ]

    return live_results + seeded_results
