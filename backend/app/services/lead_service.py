import uuid
from typing import List, Optional, Tuple

from fastapi import HTTPException, status
from sqlalchemy import desc, func, or_, select
from sqlalchemy.orm import Session

from app.models.conversation import Conversation
from app.models.lead import Lead
from app.schemas.lead import LeadCreate, LeadUpdate
from app.services.lead_scoring import score_lead


class LeadService:
    @staticmethod
    def list_leads(
        db: Session,
        search: Optional[str] = None,
        qualification_status: Optional[str] = None,
        pipeline_stage: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> Tuple[List[Lead], int]:
        filters = []
        if search:
            term = f"%{search.strip()}%"
            filters.append(
                or_(
                    Lead.full_name.ilike(term),
                    Lead.email.ilike(term),
                    Lead.phone.ilike(term),
                    Lead.preferred_location.ilike(term),
                    Lead.additional_requirements.ilike(term),
                )
            )
        if qualification_status:
            filters.append(Lead.qualification_status == qualification_status.upper())
        if pipeline_stage:
            filters.append(Lead.pipeline_stage == pipeline_stage)

        total = db.scalar(select(func.count(Lead.id)).where(*filters)) or 0
        items = (
            db.execute(
                select(Lead)
                .where(*filters)
                .order_by(desc(Lead.created_at))
                .offset(offset)
                .limit(limit)
            )
            .scalars()
            .all()
        )
        return list(items), total

    @staticmethod
    def get_lead(db: Session, lead_id: uuid.UUID) -> Lead:
        lead = db.get(Lead, lead_id)
        if not lead:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Lead not found.",
            )
        return lead

    @staticmethod
    def create_lead(db: Session, payload: LeadCreate) -> Lead:
        conversation_id = payload.source_conversation_id
        if conversation_id is None and payload.source_session_id:
            conv = db.execute(
                select(Conversation).where(Conversation.session_id == payload.source_session_id)
            ).scalar_one_or_none()
            if conv:
                conversation_id = conv.id
                if not conv.visitor_name:
                    conv.visitor_name = payload.full_name
                if not conv.visitor_email and payload.email:
                    conv.visitor_email = str(payload.email)

        scoring = score_lead(
            email=str(payload.email) if payload.email else None,
            phone=payload.phone,
            preferred_location=payload.preferred_location,
            budget=payload.budget,
            property_type=payload.property_type,
            bedrooms=payload.bedrooms,
            additional_requirements=payload.additional_requirements,
        )

        lead = Lead(
            full_name=payload.full_name.strip(),
            email=str(payload.email).lower().strip() if payload.email else None,
            phone=payload.phone.strip() if payload.phone else None,
            preferred_location=(
                payload.preferred_location.strip() if payload.preferred_location else None
            ),
            budget=payload.budget,
            property_type=payload.property_type.strip().lower() if payload.property_type else None,
            bedrooms=payload.bedrooms,
            additional_requirements=(
                payload.additional_requirements.strip() if payload.additional_requirements else None
            ),
            lead_score=scoring.score,
            qualification_status=scoring.status,
            score_breakdown=scoring.breakdown,
            source_conversation_id=conversation_id,
            source_channel=payload.source_channel,
            notes=payload.notes,
        )
        db.add(lead)
        db.commit()
        db.refresh(lead)
        return lead

    @staticmethod
    def update_lead(db: Session, lead_id: uuid.UUID, payload: LeadUpdate) -> Lead:
        lead = LeadService.get_lead(db, lead_id)
        update_data = payload.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            if field == "email" and value is not None:
                value = str(value).lower().strip()
            setattr(lead, field, value)

        # Recompute transparent rule-based score whenever lead details change
        scoring = score_lead(
            email=lead.email,
            phone=lead.phone,
            preferred_location=lead.preferred_location,
            budget=lead.budget,
            property_type=lead.property_type,
            bedrooms=lead.bedrooms,
            additional_requirements=lead.additional_requirements,
        )
        lead.lead_score = scoring.score
        lead.qualification_status = scoring.status
        lead.score_breakdown = scoring.breakdown

        db.commit()
        db.refresh(lead)
        return lead

    @staticmethod
    def delete_lead(db: Session, lead_id: uuid.UUID) -> None:
        lead = LeadService.get_lead(db, lead_id)
        db.delete(lead)
        db.commit()
