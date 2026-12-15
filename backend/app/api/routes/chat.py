from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.db.session import get_db
from app.models.admin import AdminUser
from app.schemas.chat import (
    ChatMessageIn,
    ChatResponse,
    ConversationDetailOut,
    ConversationSummaryOut,
)
from app.services.chat_service import ChatService

router = APIRouter(tags=["Chat & Conversations"])


@router.post("/chat", response_model=ChatResponse)
def send_chat_message(
    payload: ChatMessageIn,
    db: Session = Depends(get_db),
):
    """Process a visitor or demo user chat message with RAG + database property retrieval."""
    return ChatService.process_chat_message(db, payload)


@router.get("/chat/sessions/{session_id}", response_model=ConversationDetailOut)
def get_chat_session(session_id: str, db: Session = Depends(get_db)):
    """Retrieve messages for an active visitor conversation session."""
    conv = ChatService.get_conversation_by_session(db, session_id)
    return ConversationDetailOut.model_validate(conv)


@router.get("/conversations", response_model=List[ConversationSummaryOut])
def list_conversations(
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    return ChatService.list_conversations(db, search=search)


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailOut)
def get_conversation_detail(
    conversation_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    conv = ChatService.get_conversation_by_id(db, conversation_id)
    return ConversationDetailOut.model_validate(conv)
