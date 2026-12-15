from typing import Optional
import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.db.session import get_db
from app.models.admin import AdminUser
from app.schemas.lead import LeadCreate, LeadListResponse, LeadOut, LeadUpdate
from app.services.lead_service import LeadService

router = APIRouter(prefix="/leads", tags=["Leads"])


@router.get("", response_model=LeadListResponse)
def list_leads(
    search: Optional[str] = Query(default=None),
    qualification_status: Optional[str] = Query(default=None),
    pipeline_stage: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    items, total = LeadService.list_leads(
        db=db,
        search=search,
        qualification_status=qualification_status,
        pipeline_stage=pipeline_stage,
        limit=limit,
        offset=offset,
    )
    return LeadListResponse(
        items=[LeadOut.model_validate(item) for item in items],
        total=total,
    )


@router.get("/{lead_id}", response_model=LeadOut)
def get_lead(
    lead_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    lead = LeadService.get_lead(db, lead_id)
    return LeadOut.model_validate(lead)


@router.post("", response_model=LeadOut, status_code=status.HTTP_201_CREATED)
def create_lead(
    payload: LeadCreate,
    db: Session = Depends(get_db),
):
    """Public endpoint for capturing leads from the chat interface, embed widget, or enquiry forms."""
    lead = LeadService.create_lead(db, payload)
    return LeadOut.model_validate(lead)


@router.patch("/{lead_id}", response_model=LeadOut)
def update_lead(
    lead_id: uuid.UUID,
    payload: LeadUpdate,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    lead = LeadService.update_lead(db, lead_id, payload)
    return LeadOut.model_validate(lead)


@router.delete("/{lead_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lead(
    lead_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    LeadService.delete_lead(db, lead_id)
    return None
