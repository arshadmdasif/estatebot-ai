from dataclasses import dataclass
from typing import List
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.knowledge import DocumentChunk, KnowledgeDocument
from app.rag.embeddings import EmbeddingService, get_embedding_service


@dataclass
class RetrievedChunk:
    document_id: uuid.UUID
    document_title: str
    filename: str
    chunk_index: int
    content: str
    similarity: float


def retrieve_relevant_chunks(
    db: Session,
    query: str,
    top_k: int = 4,
    min_similarity: float = 0.22,
    embedding_service: EmbeddingService | None = None,
) -> List[RetrievedChunk]:
    """Retrieve the most similar indexed document chunks from pgvector."""
    clean_query = (query or "").strip()
    if not clean_query:
        return []

    embedder = embedding_service or get_embedding_service()
    query_embedding = embedder.embed_query(clean_query)

    distance_expr = DocumentChunk.embedding.cosine_distance(query_embedding)
    stmt = (
        select(
            DocumentChunk,
            KnowledgeDocument.title,
            KnowledgeDocument.filename,
            distance_expr.label("distance"),
        )
        .join(KnowledgeDocument, DocumentChunk.document_id == KnowledgeDocument.id)
        .where(KnowledgeDocument.status == "indexed")
        .order_by(distance_expr.asc())
        .limit(top_k)
    )

    rows = db.execute(stmt).all()
    results: List[RetrievedChunk] = []
    for chunk, doc_title, filename, distance in rows:
        similarity = max(0.0, min(1.0, 1.0 - float(distance)))
        if similarity >= min_similarity:
            results.append(
                RetrievedChunk(
                    document_id=chunk.document_id,
                    document_title=doc_title,
                    filename=filename,
                    chunk_index=chunk.chunk_index,
                    content=chunk.content,
                    similarity=round(similarity, 4),
                )
            )
    return results
