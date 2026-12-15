from typing import List

from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.conversation import Conversation
from app.models.knowledge import KnowledgeDocument
from app.models.lead import Lead
from app.models.property import Property
from app.schemas.dashboard import (
    ActivityItem,
    DashboardOverviewOut,
    LeadQualificationBreakdown,
)
from app.schemas.lead import LeadOut


class DashboardService:
    @staticmethod
    def get_overview(db: Session) -> DashboardOverviewOut:
        settings = get_settings()

        total_leads = db.scalar(select(func.count(Lead.id))) or 0
        hot_leads = (
            db.scalar(select(func.count(Lead.id)).where(Lead.qualification_status == "HOT")) or 0
        )
        warm_leads = (
            db.scalar(select(func.count(Lead.id)).where(Lead.qualification_status == "WARM")) or 0
        )
        cold_leads = (
            db.scalar(select(func.count(Lead.id)).where(Lead.qualification_status == "COLD")) or 0
        )

        total_properties = db.scalar(select(func.count(Property.id))) or 0
        available_properties = (
            db.scalar(
                select(func.count(Property.id)).where(Property.availability_status == "available")
            )
            or 0
        )
        total_conversations = db.scalar(select(func.count(Conversation.id))) or 0
        total_documents = db.scalar(select(func.count(KnowledgeDocument.id))) or 0

        recent_leads = (
            db.execute(select(Lead).order_by(desc(Lead.created_at)).limit(5)).scalars().all()
        )

        activities: List[ActivityItem] = []

        for lead in recent_leads[:4]:
            activities.append(
                ActivityItem(
                    id=f"lead-{lead.id}",
                    type="lead",
                    title=f"New {lead.qualification_status} Lead: {lead.full_name}",
                    description=(
                        f"Score {lead.lead_score}/100"
                        + (f" • {lead.preferred_location}" if lead.preferred_location else "")
                    ),
                    timestamp=lead.created_at,
                    badge=lead.qualification_status,
                )
            )

        recent_convs = (
            db.execute(select(Conversation).order_by(desc(Conversation.updated_at)).limit(3))
            .scalars()
            .all()
        )
        for conv in recent_convs:
            activities.append(
                ActivityItem(
                    id=f"conv-{conv.id}",
                    type="conversation",
                    title=f"Chat Session ({conv.channel})",
                    description=conv.visitor_name or f"Session {conv.session_id[:8]}...",
                    timestamp=conv.updated_at,
                    badge=conv.status.upper(),
                )
            )

        recent_docs = (
            db.execute(
                select(KnowledgeDocument).order_by(desc(KnowledgeDocument.created_at)).limit(2)
            )
            .scalars()
            .all()
        )
        for doc in recent_docs:
            activities.append(
                ActivityItem(
                    id=f"doc-{doc.id}",
                    type="knowledge",
                    title=f"Knowledge Document: {doc.title}",
                    description=f"{doc.chunk_count} vector chunks ({doc.file_type.upper()})",
                    timestamp=doc.created_at,
                    badge=doc.status.upper(),
                )
            )

        activities.sort(key=lambda item: item.timestamp, reverse=True)

        return DashboardOverviewOut(
            total_leads=total_leads,
            hot_leads=hot_leads,
            warm_leads=warm_leads,
            cold_leads=cold_leads,
            total_properties=total_properties,
            available_properties=available_properties,
            total_conversations=total_conversations,
            total_documents=total_documents,
            groq_configured=settings.is_groq_configured,
            qualification_chart=LeadQualificationBreakdown(
                hot=hot_leads, warm=warm_leads, cold=cold_leads
            ),
            recent_enquiries=[LeadOut.model_validate(l) for l in recent_leads],
            recent_activity=activities[:8],
        )
