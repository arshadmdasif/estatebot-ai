from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.db.session import get_db
from app.models.admin import AdminUser
from app.rag.retriever import retrieve_relevant_chunks
from app.schemas.knowledge import (
    KnowledgeDocumentDetailOut,
    KnowledgeDocumentOut,
    KnowledgeSearchHit,
    KnowledgeSearchQuery,
)
from app.services.knowledge_service import KnowledgeService

router = APIRouter(prefix="/knowledge", tags=["Knowledge Base (RAG)"])


@router.get("", response_model=List[KnowledgeDocumentOut])
def list_documents(
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    docs = KnowledgeService.list_documents(db)
    return [KnowledgeDocumentOut.model_validate(doc) for doc in docs]


@router.get("/{document_id}", response_model=KnowledgeDocumentDetailOut)
def get_document(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    doc = KnowledgeService.get_document_with_chunks(db, document_id)
    return KnowledgeDocumentDetailOut.model_validate(doc)


@router.post("/upload", response_model=KnowledgeDocumentOut, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    title: Optional[str] = Form(default=None),
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    doc = await KnowledgeService.upload_and_index(db, file=file, title=title)
    return KnowledgeDocumentOut.model_validate(doc)


@router.post("/{document_id}/reindex", response_model=KnowledgeDocumentOut)
def reindex_document(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    doc = KnowledgeService.reindex_document(db, document_id)
    return KnowledgeDocumentOut.model_validate(doc)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: uuid.UUID,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    KnowledgeService.delete_document(db, document_id)
    return None


@router.post("/search", response_model=List[KnowledgeSearchHit])
def search_knowledge_base(
    payload: KnowledgeSearchQuery,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(get_current_admin),
):
    hits = retrieve_relevant_chunks(
        db=db,
        query=payload.query,
        top_k=max(1, min(payload.top_k, 10)),
        min_similarity=0.15,
    )
    return [
        KnowledgeSearchHit(
            document_id=hit.document_id,
            document_title=hit.document_title,
            filename=hit.filename,
            chunk_index=hit.chunk_index,
            content=hit.content,
            similarity=hit.similarity,
        )
        for hit in hits
    ]
