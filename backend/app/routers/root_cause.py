"""Root Cause Analysis (CivicDNA) Router"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.models.models import RootCauseChain
from app.routers.auth import get_current_user, User
from app.services import graph_service
from app.ml.root_cause_engine import detect_root_cause_clusters

router = APIRouter()


@router.get("")
async def list_root_causes(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Returns CivicDNA root cause chains from TWO sources, clearly labeled:

    1. Live-detected clusters: computed right now by scanning actual
       complaints for spatial-temporal-categorical correlation (see
       app/ml/root_cause_engine.py). Every node, evidence step, and
       complaint ID is real and traceable.

    2. Illustrative reference chains: hand-authored examples seeded for
       demo continuity (so the page never appears empty on a fresh
       database), explicitly tagged detection_method="illustrative_seed"
       so the distinction is never hidden from whoever is looking at
       the response.
    """
    live_clusters = await detect_root_cause_clusters(db)

    result = await db.execute(select(RootCauseChain).where(RootCauseChain.status == "active"))
    seeded_chains = result.scalars().all()

    # Best-effort mirror into Neo4j so native graph queries stay current.
    for rc in seeded_chains:
        graph = rc.dependency_graph or {}
        graph_service.sync_root_cause_chain(
            chain_id=rc.id, title=rc.title,
            nodes=graph.get("nodes", []), edges=graph.get("edges", []),
        )
    for cluster in live_clusters:
        graph_service.sync_root_cause_chain(
            chain_id=cluster["id"], title=cluster["title"],
            nodes=cluster["dependency_graph"]["nodes"], edges=cluster["dependency_graph"]["edges"],
        )

    seeded_formatted = [
        {
            "id": rc.id,
            "title": rc.title,
            "root_cause": rc.root_cause,
            "affected_categories": rc.affected_categories,
            "evidence_chain": rc.evidence_chain,
            "dependency_graph": rc.dependency_graph,
            "recommended_intervention": rc.recommended_intervention,
            "estimated_impact_score": rc.estimated_impact_score,
            "confidence": rc.confidence,
            "status": rc.status,
            "created_at": rc.created_at.isoformat() if rc.created_at else None,
            "detection_method": "illustrative_seed",
        }
        for rc in seeded_chains
    ]

    live_formatted = [
        {
            "id": c["id"],
            "title": c["title"],
            "root_cause": c["root_cause"],
            "affected_categories": c["affected_categories"],
            "evidence_chain": c["evidence_chain"],
            "dependency_graph": c["dependency_graph"],
            "recommended_intervention": c["recommended_intervention"],
            "estimated_impact_score": c["estimated_impact_score"],
            "confidence": c["confidence"],
            "status": "active",
            "created_at": None,
            "detection_method": c["detection_method"],
        }
        for c in live_clusters
    ]

    # Live, real detections surface first — they're the more interesting result
    return live_formatted + seeded_formatted


@router.get("/by-ward/{ward_name}")
async def root_causes_by_ward(
    ward_name: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Find root cause chains connected to a ward. Tries a native Neo4j graph
    traversal first; if Neo4j isn't configured, falls back to scanning the
    Postgres-stored evidence_chain JSON directly so this endpoint always
    returns a correct answer regardless of deployment configuration.
    """
    graph_result = graph_service.get_connected_chains(ward_name)
    if graph_result is not None:
        return {"source": "neo4j", "chains": graph_result}

    # Fallback: scan Postgres JSON evidence chains for a ward name match
    result = await db.execute(select(RootCauseChain).where(RootCauseChain.status == "active"))
    chains = result.scalars().all()
    matches = [
        {"id": rc.id, "title": rc.title}
        for rc in chains
        if any(ward_name.lower() in str(ev.get("ward", "")).lower() for ev in (rc.evidence_chain or []))
    ]
    return {"source": "postgres_fallback", "chains": matches}
