"""
DELHIOS Database Models
"""

from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Text,
    ForeignKey, Enum, JSON, Index
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum
import uuid


def generate_id():
    return str(uuid.uuid4())


# ─── Enums ────────────────────────────────────────────────────────────────────

class ComplaintCategory(str, enum.Enum):
    WATER = "water"
    ROADS = "roads"
    ELECTRICITY = "electricity"
    SANITATION = "sanitation"
    DRAINAGE = "drainage"
    PUBLIC_SAFETY = "public_safety"
    ENVIRONMENT = "environment"
    TRAFFIC = "traffic"
    HEALTHCARE = "healthcare"
    OTHERS = "others"


class ComplaintStatus(str, enum.Enum):
    SUBMITTED = "submitted"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    ESCALATED = "escalated"
    CLOSED = "closed"
    REJECTED = "rejected"


class ComplaintSeverity(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class UserRole(str, enum.Enum):
    CITIZEN = "citizen"
    FIELD_OFFICER = "field_officer"
    DEPARTMENT_HEAD = "department_head"
    CM_OFFICE = "cm_office"
    ADMIN = "admin"


class IntakeChannel(str, enum.Enum):
    WEB = "web"
    WHATSAPP = "whatsapp"
    VOICE = "voice"
    SMS = "sms"
    IVR = "ivr"
    QR_CODE = "qr_code"
    MOBILE_APP = "mobile_app"


class EscalationLevel(str, enum.Enum):
    DEPARTMENT = "department"
    SUPERVISOR = "supervisor"
    COMMISSIONER = "commissioner"
    CM_OFFICE = "cm_office"


# ─── Core Models ──────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_id)
    email = Column(String, unique=True, nullable=False, index=True)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.CITIZEN)
    ward_id = Column(String, ForeignKey("wards.id"), nullable=True)
    department_id = Column(String, ForeignKey("departments.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    profile_image = Column(String)
    preferred_language = Column(String, default="en")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    ward = relationship("Ward", back_populates="users")
    department = relationship("Department", back_populates="staff")
    complaints = relationship("Complaint", back_populates="citizen", foreign_keys="Complaint.citizen_id")
    assigned_complaints = relationship("Complaint", back_populates="assigned_officer", foreign_keys="Complaint.assigned_officer_id")


class Ward(Base):
    __tablename__ = "wards"

    id = Column(String, primary_key=True, default=generate_id)
    ward_number = Column(Integer, unique=True, nullable=False)
    name = Column(String, nullable=False)
    district = Column(String, nullable=False)
    zone = Column(String, nullable=False)
    constituency = Column(String)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    boundary_geojson = Column(JSON)
    population = Column(Integer)
    area_sqkm = Column(Float)
    health_score = Column(Float, default=75.0)  # 0-100
    water_score = Column(Float, default=75.0)
    electricity_score = Column(Float, default=75.0)
    roads_score = Column(Float, default=75.0)
    sanitation_score = Column(Float, default=75.0)
    traffic_score = Column(Float, default=75.0)
    risk_level = Column(String, default="green")  # green, yellow, red
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    users = relationship("User", back_populates="ward")
    complaints = relationship("Complaint", back_populates="ward")
    predictions = relationship("Prediction", back_populates="ward")


class Department(Base):
    __tablename__ = "departments"

    id = Column(String, primary_key=True, default=generate_id)
    name = Column(String, nullable=False)
    code = Column(String, unique=True, nullable=False)
    head_name = Column(String)
    contact_email = Column(String)
    contact_phone = Column(String)
    categories = Column(JSON)  # list of complaint categories this dept handles
    sla_hours = Column(Integer, default=72)  # Service Level Agreement in hours
    samadhan_score = Column(Float, default=70.0)  # 0-100 performance score
    resolution_rate = Column(Float, default=0.75)
    avg_resolution_hours = Column(Float, default=48.0)
    citizen_satisfaction = Column(Float, default=3.5)  # out of 5
    active_complaints = Column(Integer, default=0)
    total_resolved = Column(Integer, default=0)
    escalation_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    staff = relationship("User", back_populates="department")
    complaints = relationship("Complaint", back_populates="department")


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(String, primary_key=True, default=generate_id)
    complaint_number = Column(String, unique=True, nullable=False)  # DEL-2024-XXXXX
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    category = Column(Enum(ComplaintCategory), nullable=False)
    status = Column(Enum(ComplaintStatus), default=ComplaintStatus.SUBMITTED)
    severity = Column(Enum(ComplaintSeverity), default=ComplaintSeverity.MEDIUM)
    intake_channel = Column(Enum(IntakeChannel), default=IntakeChannel.WEB)

    # Location
    latitude = Column(Float)
    longitude = Column(Float)
    address = Column(String)
    ward_id = Column(String, ForeignKey("wards.id"))

    # People
    citizen_id = Column(String, ForeignKey("users.id"))
    department_id = Column(String, ForeignKey("departments.id"))
    assigned_officer_id = Column(String, ForeignKey("users.id"))

    # AI Analysis
    ai_category_confidence = Column(Float)
    ai_severity_assessment = Column(String)
    ai_root_cause_hints = Column(JSON)
    ai_duplicate_of = Column(String, ForeignKey("complaints.id"), nullable=True)
    language_detected = Column(String, default="en")
    sentiment_score = Column(Float)  # -1 to 1

    # Media
    images = Column(JSON, default=list)  # cloudinary URLs
    videos = Column(JSON, default=list)
    voice_note_url = Column(String)
    voice_transcription = Column(Text)

    # Resolution
    resolution_notes = Column(Text)
    citizen_verified = Column(Boolean, default=False)
    citizen_rating = Column(Integer)  # 1-5
    citizen_feedback = Column(Text)

    # Tracking
    escalation_level = Column(Enum(EscalationLevel), nullable=True)
    escalation_reason = Column(String)
    sla_deadline = Column(DateTime(timezone=True))
    sla_breached = Column(Boolean, default=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    resolved_at = Column(DateTime(timezone=True))
    closed_at = Column(DateTime(timezone=True))

    ward = relationship("Ward", back_populates="complaints")
    citizen = relationship("User", back_populates="complaints", foreign_keys=[citizen_id])
    department = relationship("Department", back_populates="complaints")
    assigned_officer = relationship("User", back_populates="assigned_complaints", foreign_keys=[assigned_officer_id])
    timeline = relationship("ComplaintTimeline", back_populates="complaint")
    duplicate_original = relationship("Complaint", remote_side="Complaint.id", foreign_keys=[ai_duplicate_of])

    __table_args__ = (
        Index("idx_complaint_ward", "ward_id"),
        Index("idx_complaint_status", "status"),
        Index("idx_complaint_category", "category"),
        Index("idx_complaint_created", "created_at"),
        Index("idx_complaint_location", "latitude", "longitude"),
    )


class ComplaintTimeline(Base):
    __tablename__ = "complaint_timelines"

    id = Column(String, primary_key=True, default=generate_id)
    complaint_id = Column(String, ForeignKey("complaints.id"), nullable=False)
    action = Column(String, nullable=False)
    description = Column(Text)
    performed_by_id = Column(String, ForeignKey("users.id"))
    performed_by_name = Column(String)
    old_status = Column(String)
    new_status = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    complaint = relationship("Complaint", back_populates="timeline")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(String, primary_key=True, default=generate_id)
    ward_id = Column(String, ForeignKey("wards.id"), nullable=False)
    category = Column(Enum(ComplaintCategory), nullable=False)
    prediction_date = Column(DateTime(timezone=True), nullable=False)  # when the event is predicted
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
    probability = Column(Float, nullable=False)  # 0-1
    predicted_severity = Column(String)  # low, medium, high, critical
    confidence_score = Column(Float)
    predicted_complaint_count = Column(Integer)
    trend_direction = Column(String)  # increasing, stable, decreasing
    key_factors = Column(JSON)  # list of contributing factors
    recommended_actions = Column(JSON)  # list of suggested interventions
    model_version = Column(String, default="prahari-v1")
    is_active = Column(Boolean, default=True)

    ward = relationship("Ward", back_populates="predictions")


class RootCauseChain(Base):
    __tablename__ = "root_cause_chains"

    id = Column(String, primary_key=True, default=generate_id)
    title = Column(String, nullable=False)
    root_cause = Column(Text, nullable=False)
    affected_categories = Column(JSON)  # list of categories involved
    complaint_ids = Column(JSON)  # list of related complaint IDs
    ward_ids = Column(JSON)  # list of affected wards
    evidence_chain = Column(JSON)  # ordered list of evidence nodes
    dependency_graph = Column(JSON)  # graph structure for visualization
    recommended_intervention = Column(Text)
    intervention_department_id = Column(String, ForeignKey("departments.id"))
    estimated_impact_score = Column(Float)  # 0-100
    confidence = Column(Float)  # 0-1
    status = Column(String, default="active")  # active, resolved, monitoring
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    resolved_at = Column(DateTime(timezone=True))


class Escalation(Base):
    __tablename__ = "escalations"

    id = Column(String, primary_key=True, default=generate_id)
    complaint_id = Column(String, ForeignKey("complaints.id"), nullable=False)
    from_level = Column(String)
    to_level = Column(Enum(EscalationLevel), nullable=False)
    reason = Column(String, nullable=False)
    triggered_by = Column(String)  # "auto_sla", "auto_cluster", "manual", "citizen"
    escalated_by_id = Column(String, ForeignKey("users.id"))
    resolved = Column(Boolean, default=False)
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, default=generate_id)
    user_id = Column(String, ForeignKey("users.id"))
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    channel = Column(String)  # whatsapp, sms, email, push
    complaint_id = Column(String, ForeignKey("complaints.id"), nullable=True)
    is_read = Column(Boolean, default=False)
    sent_at = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String, default="sent")  # sent, delivered, failed


class ResourceAllocation(Base):
    __tablename__ = "resource_allocations"

    id = Column(String, primary_key=True, default=generate_id)
    ward_id = Column(String, ForeignKey("wards.id"))
    department_id = Column(String, ForeignKey("departments.id"))
    resource_type = Column(String)  # vehicles, personnel, equipment
    resource_name = Column(String)
    quantity = Column(Integer)
    allocated_at = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String, default="active")  # active, returned, damaged
    notes = Column(Text)


class DailyMetrics(Base):
    __tablename__ = "daily_metrics"

    id = Column(String, primary_key=True, default=generate_id)
    date = Column(DateTime(timezone=True), nullable=False)
    total_complaints = Column(Integer, default=0)
    new_complaints = Column(Integer, default=0)
    resolved_complaints = Column(Integer, default=0)
    escalated_complaints = Column(Integer, default=0)
    avg_resolution_hours = Column(Float)
    city_health_score = Column(Float)
    citizen_satisfaction_avg = Column(Float)
    category_breakdown = Column(JSON)
    ward_breakdown = Column(JSON)
    department_breakdown = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
