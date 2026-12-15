from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel

from app.schemas.lead import LeadOut


class LeadQualificationBreakdown(BaseModel):
    hot: int
    warm: int
    cold: int


class ActivityItem(BaseModel):
    id: str
    type: str
    title: str
    description: str
    timestamp: datetime
    badge: Optional[str] = None


class DashboardOverviewOut(BaseModel):
    total_leads: int
    hot_leads: int
    warm_leads: int
    cold_leads: int
    total_properties: int
    available_properties: int
    total_conversations: int
    total_documents: int
    groq_configured: bool
    qualification_chart: LeadQualificationBreakdown
    recent_enquiries: List[LeadOut]
    recent_activity: List[ActivityItem]


class SystemSettingsOut(BaseModel):
    app_name: str
    app_env: str
    groq_configured: bool
    groq_model: str
    embedding_model: str
    embedding_dimension: int
    database_connected: bool
    pgvector_enabled: bool
    max_upload_size_mb: int
    cors_origins: List[str]
