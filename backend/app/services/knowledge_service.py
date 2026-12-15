import logging
from pathlib import Path
from typing import List, Optional
import uuid

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.models.knowledge import DocumentChunk, KnowledgeDocument
from app.rag.chunker import estimate_tokens, split_text_into_chunks
from app.rag.embeddings import EmbeddingService, get_embedding_service
from app.rag.extractor import extract_text_from_file

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {".pdf", ".txt"}


class KnowledgeService:
    @staticmethod
    def list_documents(db: Session) -> List[KnowledgeDocument]:
        return list(
            db.execute(select(KnowledgeDocument).order_by(desc(KnowledgeDocument.created_at)))
            .scalars()
            .all()
        )

    @staticmethod
    def get_document_with_chunks(
        db: Session, document_id: uuid.UUID
    ) -> KnowledgeDocument:
        doc = db.execute(
            select(KnowledgeDocument)
            .options(joinedload(KnowledgeDocument.chunks))
            .where(KnowledgeDocument.id == document_id)
        ).unique().scalar_one_or_none()
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Knowledge document not found.",
            )
        return doc

    @staticmethod
    def _index_document_file(
        db: Session,
        doc: KnowledgeDocument,
        file_path: Path,
        embedder: Optional[EmbeddingService] = None,
    ) -> KnowledgeDocument:
        try:
            text = extract_text_from_file(file_path, doc.file_type)
            chunks_text = split_text_into_chunks(text)
            if not chunks_text:
                raise ValueError("Document produced zero indexable text chunks.")

            embedding_service = embedder or get_embedding_service()
            vectors = embedding_service.embed_texts(chunks_text)

            # Remove existing chunks before inserting fresh ones (supports re-indexing)
            db.query(DocumentChunk).filter(DocumentChunk.document_id == doc.id).delete()
            db.flush()

            for idx, (chunk_str, vec) in enumerate(zip(chunks_text, vectors)):
                db.add(
                    DocumentChunk(
                        document_id=doc.id,
                        chunk_index=idx,
                        content=chunk_str,
                        token_estimate=estimate_tokens(chunk_str),
                        embedding=vec,
                    )
                )

            doc.status = "indexed"
            doc.chunk_count = len(chunks_text)
            doc.error_message = None
            db.commit()
            db.refresh(doc)
            return doc
        except Exception as exc:
            db.rollback()
            doc.status = "failed"
            doc.error_message = str(exc)
            db.add(doc)
            db.commit()
            db.refresh(doc)
            logger.exception("Failed to index document %s", doc.id)
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Failed to index document: {exc}",
            ) from exc

    @staticmethod
    async def upload_and_index(
        db: Session,
        file: UploadFile,
        title: Optional[str] = None,
        embedder: Optional[EmbeddingService] = None,
    ) -> KnowledgeDocument:
        settings = get_settings()
        original_name = Path(file.filename or "document.txt").name
        ext = Path(original_name).suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only PDF (.pdf) and plain text (.txt) files are supported.",
            )

        content = await file.read()
        max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
        if len(content) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            )
        if len(content) > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
            )

        doc_id = uuid.uuid4()
        safe_storage_name = f"{doc_id}{ext}"
        dest_path = settings.upload_path / safe_storage_name
        dest_path.write_bytes(content)

        doc_title = (title or Path(original_name).stem.replace("_", " ").replace("-", " ")).strip()
        doc = KnowledgeDocument(
            id=doc_id,
            title=doc_title or original_name,
            filename=original_name,
            file_type=ext.lstrip("."),
            file_size_bytes=len(content),
            storage_path=str(dest_path),
            status="processing",
            chunk_count=0,
            is_demo=False,
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)

        return KnowledgeService._index_document_file(db, doc, dest_path, embedder=embedder)

    @staticmethod
    def ingest_local_file(
        db: Session,
        file_path: Path,
        title: str,
        filename: str,
        is_demo: bool = False,
        embedder: Optional[EmbeddingService] = None,
    ) -> KnowledgeDocument:
        """Ingest an on-disk file (used for demo seeding and CLI indexing)."""
        ext = file_path.suffix.lower().lstrip(".")
        raw_bytes = file_path.read_bytes()
        doc = KnowledgeDocument(
            title=title,
            filename=filename,
            file_type=ext,
            file_size_bytes=len(raw_bytes),
            storage_path=str(file_path),
            status="processing",
            chunk_count=0,
            is_demo=is_demo,
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)
        return KnowledgeService._index_document_file(db, doc, file_path, embedder=embedder)

    @staticmethod
    def reindex_document(
        db: Session,
        document_id: uuid.UUID,
        embedder: Optional[EmbeddingService] = None,
    ) -> KnowledgeDocument:
        doc = db.get(KnowledgeDocument, document_id)
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Knowledge document not found.",
            )
        file_path = Path(doc.storage_path)
        if not file_path.exists():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Original uploaded file could not be found on disk for re-indexing.",
            )
        return KnowledgeService._index_document_file(db, doc, file_path, embedder=embedder)

    @staticmethod
    def delete_document(db: Session, document_id: uuid.UUID) -> None:
        doc = db.get(KnowledgeDocument, document_id)
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Knowledge document not found.",
            )
        storage_path = Path(doc.storage_path)
        db.delete(doc)
        db.commit()

        # Only delete non-demo uploaded files from uploads dir
        if not doc.is_demo and storage_path.exists():
            try:
                storage_path.unlink()
            except OSError:
                logger.warning("Could not delete stored file %s", storage_path)
