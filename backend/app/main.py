"""
DELHIOS Backend — FastAPI Application Entry Point
AI-Powered Self-Healing Governance Operating System
Chief Minister's Office, Delhi
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from contextlib import asynccontextmanager
import logging

from app.core.config import settings
from app.core.database import engine, Base
from app.routers import (
    auth,
    complaints,
    wards,
    departments,
    officers,
    predictions,
    root_cause,
    analytics,
    copilot,
    reports,
    notifications,
    citizens,
    health_index,
    escalations,
    resources,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan — startup and shutdown."""
    logger.info("DELHIOS starting up...")
    # Tables are created via Alembic migrations in production
    # For development, create them directly
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables initialized.")
    yield
    logger.info("DELHIOS shutting down...")


app = FastAPI(
    title="DELHIOS API",
    description="AI-Powered Self-Healing Governance Operating System — Chief Minister's Office, Delhi",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan,
    redirect_slashes=False,
)

# Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Routers
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
app.include_router(complaints.router, prefix="/api/v1/complaints", tags=["Complaints"])
app.include_router(wards.router, prefix="/api/v1/wards", tags=["Wards"])
app.include_router(departments.router, prefix="/api/v1/departments", tags=["Departments"])
app.include_router(officers.router, prefix="/api/v1/officers", tags=["Officers"])
app.include_router(predictions.router, prefix="/api/v1/predictions", tags=["Predictions — PRAHARI"])
app.include_router(root_cause.router, prefix="/api/v1/root-cause", tags=["Root Cause — CivicDNA"])
app.include_router(analytics.router, prefix="/api/v1/analytics", tags=["Analytics"])
app.include_router(copilot.router, prefix="/api/v1/copilot", tags=["AI Copilot"])
app.include_router(reports.router, prefix="/api/v1/reports", tags=["Reports"])
app.include_router(notifications.router, prefix="/api/v1/notifications", tags=["Notifications"])
app.include_router(citizens.router, prefix="/api/v1/citizens", tags=["Citizens"])
app.include_router(health_index.router, prefix="/api/v1/health-index", tags=["City Health Index"])
app.include_router(escalations.router, prefix="/api/v1/escalations", tags=["Escalations"])
app.include_router(resources.router, prefix="/api/v1/resources", tags=["Resources"])


@app.get("/")
async def root():
    return {
        "system": "DELHIOS",
        "version": "1.0.0",
        "status": "operational",
        "description": "AI-Powered Self-Healing Governance Operating System",
        "office": "Chief Minister's Office, Delhi",
    }


@app.get("/api/v1/status")
async def system_status():
    return {
        "status": "operational",
        "modules": {
            "delhios": "online",
            "prahari": "online",
            "drishti": "online",
            "civic_dna": "online",
        },
    }
