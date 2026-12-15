import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class KnowledgeDocumentOut(BaseModel):
    id: uuid.UUID
    title: str
    filename: str
    file_type: str
    file_size_bytes: int
    status: str
    chunk_count: int
    error_message: Optional[str]
    is_demo: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class KnowledgeChunkOut(BaseModel):
    id: uuid.UUID
    chunk_index: int
    content: str
    token_estimate: int

    model_config = {"from_attributes": True}


class KnowledgeDocumentDetailOut(KnowledgeDocumentOut):
    chunks: List[KnowledgeChunkOut] = []


class KnowledgeSearchQuery(BaseModel):
    query: str
    top_k: int = 4


class KnowledgeSearchHit(BaseModel):
    document_id: uuid.UUID
    document_title: str
    filename: str
    chunk_index: int
    content: str
    similarity: float
