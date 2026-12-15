import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from app.schemas.property import PropertyOut


class SourceReference(BaseModel):
    document_id: uuid.UUID
    document_title: str
    filename: str
    chunk_index: int
    similarity: float
    excerpt: str


class ChatMessageIn(BaseModel):
    session_id: Optional[str] = Field(default=None, max_length=100)
    message: str = Field(min_length=1, max_length=4000)
    channel: str = Field(default="web_chat", max_length=40)
    visitor_name: Optional[str] = Field(default=None, max_length=150)
    visitor_email: Optional[str] = Field(default=None, max_length=200)


class MessageOut(BaseModel):
    id: uuid.UUID
    conversation_id: uuid.UUID
    role: str
    content: str
    sources: Optional[List[Dict[str, Any]]] = None
    recommended_property_ids: Optional[List[str]] = None
    model_used: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatResponse(BaseModel):
    session_id: str
    conversation_id: uuid.UUID
    user_message: MessageOut
    assistant_message: MessageOut
    sources: List[SourceReference] = Field(default_factory=list)
    recommended_properties: List[PropertyOut] = Field(default_factory=list)
    groq_configured: bool
    configuration_warning: Optional[str] = None


class ConversationSummaryOut(BaseModel):
    id: uuid.UUID
    session_id: str
    visitor_name: Optional[str]
    visitor_email: Optional[str]
    channel: str
    status: str
    message_count: int
    last_message_preview: Optional[str] = None
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ConversationDetailOut(BaseModel):
    id: uuid.UUID
    session_id: str
    visitor_name: Optional[str]
    visitor_email: Optional[str]
    channel: str
    status: str
    created_at: datetime
    updated_at: datetime
    messages: List[MessageOut]

    model_config = {"from_attributes": True}
