import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field

QualificationStatus = Literal["HOT", "WARM", "COLD"]
PipelineStage = Literal["new", "contacted", "viewing_scheduled", "closed", "archived"]


class LeadCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=50)
    preferred_location: Optional[str] = Field(default=None, max_length=200)
    budget: Optional[Decimal] = Field(default=None, ge=0)
    property_type: Optional[str] = Field(default=None, max_length=50)
    bedrooms: Optional[int] = Field(default=None, ge=0, le=50)
    additional_requirements: Optional[str] = Field(default=None, max_length=3000)
    source_conversation_id: Optional[uuid.UUID] = None
    source_session_id: Optional[str] = Field(default=None, max_length=100)
    source_channel: str = Field(default="chat", max_length=40)
    notes: Optional[str] = Field(default=None, max_length=3000)


class LeadUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=50)
    preferred_location: Optional[str] = Field(default=None, max_length=200)
    budget: Optional[Decimal] = Field(default=None, ge=0)
    property_type: Optional[str] = Field(default=None, max_length=50)
    bedrooms: Optional[int] = Field(default=None, ge=0, le=50)
    additional_requirements: Optional[str] = Field(default=None, max_length=3000)
    pipeline_stage: Optional[PipelineStage] = None
    notes: Optional[str] = Field(default=None, max_length=3000)


class LeadOut(BaseModel):
    id: uuid.UUID
    full_name: str
    email: Optional[str]
    phone: Optional[str]
    preferred_location: Optional[str]
    budget: Optional[Decimal]
    property_type: Optional[str]
    bedrooms: Optional[int]
    additional_requirements: Optional[str]
    lead_score: int
    qualification_status: QualificationStatus
    pipeline_stage: str
    score_breakdown: Dict[str, Any]
    source_conversation_id: Optional[uuid.UUID]
    source_channel: str
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LeadListResponse(BaseModel):
    items: List[LeadOut]
    total: int
