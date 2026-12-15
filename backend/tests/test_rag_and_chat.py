import math
import re
from pathlib import Path
from typing import List
from unittest.mock import MagicMock

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.rag.embeddings import EmbeddingService
from app.rag.extractor import extract_text_from_file
from app.schemas.chat import ChatMessageIn
from app.services.chat_service import ChatService
from app.services.groq_client import GroqClientService


class DeterministicTestEmbedder(EmbeddingService):
    """Fast deterministic 384-d unit-vector embedder for isolated RAG & pgvector tests."""

    def __init__(self) -> None:
        super().__init__(model_name="deterministic-test-384")

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        vectors: List[List[float]] = []
        for text in texts:
            vec = [0.0] * 384
            for token in re.findall(r"[a-z0-9]+", text.lower()):
                idx = sum(ord(ch) for ch in token) % 384
                vec[idx] += 1.0
            norm = math.sqrt(sum(v * v for v in vec)) or 1.0
            vectors.append([v / norm for v in vec])
        return vectors


def test_document_ingestion_retrieval_reindex_and_delete(
    client: TestClient,
    admin_headers: dict[str, str],
    monkeypatch,
) -> None:
    embedder = DeterministicTestEmbedder()
    monkeypatch.setattr("app.services.knowledge_service.get_embedding_service", lambda: embedder)
    monkeypatch.setattr("app.rag.retriever.get_embedding_service", lambda: embedder)

    # Reject unsupported file extension
    bad_upload = client.post(
        "/api/knowledge/upload",
        headers=admin_headers,
        files={"file": ("malware.exe", b"binary", "application/octet-stream")},
    )
    assert bad_upload.status_code == 400

    # Upload a TXT agency document
    doc_content = (
        b"Escrow deposit policy: Buyers submit a 3 percent earnest money deposit within 48 hours.\n\n"
        b"Closing timeline: Cash closings complete in 10 to 14 days while financed closings take 30 days."
    )
    upload_resp = client.post(
        "/api/knowledge/upload",
        headers=admin_headers,
        data={"title": "Escrow Policy Guide"},
        files={"file": ("escrow_policy.txt", doc_content, "text/plain")},
    )
    assert upload_resp.status_code == 201
    doc = upload_resp.json()
    doc_id = doc["id"]
    assert doc["status"] == "indexed"
    assert doc["chunk_count"] >= 1

    # Search vector database
    search_resp = client.post(
        "/api/knowledge/search",
        headers=admin_headers,
        json={"query": "earnest money escrow deposit policy", "top_k": 3},
    )
    assert search_resp.status_code == 200
    hits = search_resp.json()
    assert len(hits) >= 1
    assert hits[0]["document_title"] == "Escrow Policy Guide"

    # Re-index document
    reindex_resp = client.post(f"/api/knowledge/{doc_id}/reindex", headers=admin_headers)
    assert reindex_resp.status_code == 200
    assert reindex_resp.json()["status"] == "indexed"

    # Delete document
    del_resp = client.delete(f"/api/knowledge/{doc_id}", headers=admin_headers)
    assert del_resp.status_code == 204


def test_chat_endpoint_unconfigured_groq_and_grounded_properties(
    client: TestClient,
    admin_headers: dict[str, str],
    monkeypatch,
) -> None:
    embedder = DeterministicTestEmbedder()
    monkeypatch.setattr("app.services.knowledge_service.get_embedding_service", lambda: embedder)
    monkeypatch.setattr("app.rag.retriever.get_embedding_service", lambda: embedder)
    # Seed one property and one knowledge document
    client.post(
        "/api/properties",
        headers=admin_headers,
        json={
            "title": "Sunset Terrace Condo",
            "description": "Oceanfront 2 bedroom condo in Miami Beach with concierge.",
            "property_type": "apartment",
            "location": "Miami Beach, FL",
            "price": 695000,
            "bedrooms": 2,
            "bathrooms": 2.0,
            "area_sqft": 1350,
            "availability_status": "available",
            "features": ["Ocean View"],
        },
    )
    client.post(
        "/api/knowledge/upload",
        headers=admin_headers,
        data={"title": "Viewing Schedule FAQ"},
        files={
            "file": (
                "viewing.txt",
                b"Property viewings are available daily from 9 AM to 6 PM in Miami Beach.",
                "text/plain",
            )
        },
    )

    # Without GROQ_API_KEY configured, chat must clearly disclose configuration warning
    chat_resp = client.post(
        "/api/chat",
        json={
            "session_id": "test-session-1",
            "message": "Show me a 2 bedroom apartment in Miami Beach and viewing hours",
        },
    )
    assert chat_resp.status_code == 200
    data = chat_resp.json()
    assert data["groq_configured"] is False
    assert "GROQ_API_KEY" in data["configuration_warning"]
    assert data["assistant_message"]["model_used"] == "unconfigured"
    assert len(data["recommended_properties"]) >= 1
    assert data["recommended_properties"][0]["title"] == "Sunset Terrace Condo"
    assert len(data["sources"]) >= 1

    # Session history must be persisted
    session_resp = client.get("/api/chat/sessions/test-session-1")
    assert session_resp.status_code == 200
    assert len(session_resp.json()["messages"]) == 2


def test_chat_service_with_mocked_groq_passes_db_and_rag_context(
    db_session: Session,
    client: TestClient,
    admin_headers: dict[str, str],
    monkeypatch,
) -> None:
    embedder = DeterministicTestEmbedder()
    monkeypatch.setattr("app.services.knowledge_service.get_embedding_service", lambda: embedder)
    monkeypatch.setattr("app.rag.retriever.get_embedding_service", lambda: embedder)

    client.post(
        "/api/properties",
        headers=admin_headers,
        json={
            "title": "Austin Courtyard Villa",
            "description": "Modern 4 bedroom villa with saltwater pool.",
            "property_type": "villa",
            "location": "Austin, TX",
            "price": 1250000,
            "bedrooms": 4,
            "bathrooms": 3.5,
            "area_sqft": 3100,
            "availability_status": "available",
            "features": ["Saltwater Pool"],
        },
    )

    mock_groq = MagicMock(spec=GroqClientService)
    mock_groq.is_configured = True
    mock_groq.generate_chat_completion.return_value = (
        "The Austin Courtyard Villa is available at $1,250,000 with 4 bedrooms.",
        "llama-3.3-70b-versatile",
    )

    result = ChatService.process_chat_message(
        db=db_session,
        payload=ChatMessageIn(
            session_id="test-groq-session",
            message="Do you have a 4 bedroom villa in Austin?",
        ),
        groq_service=mock_groq,
        embedding_service=embedder,
    )

    assert result.groq_configured is True
    assert result.assistant_message.model_used == "llama-3.3-70b-versatile"
    assert "$1,250,000" in result.assistant_message.content

    # Verify Groq received grounded property context from PostgreSQL
    called_messages = mock_groq.generate_chat_completion.call_args[0][0]
    system_context = "\n".join(m["content"] for m in called_messages if m["role"] == "system")
    assert "Austin Courtyard Villa" in system_context
    assert "1,250,000" in system_context


def test_pdf_text_extraction_and_upload(
    client: TestClient,
    admin_headers: dict[str, str],
    tmp_path: Path,
    monkeypatch,
) -> None:
    embedder = DeterministicTestEmbedder()
    monkeypatch.setattr("app.services.knowledge_service.get_embedding_service", lambda: embedder)

    # Minimal valid single-page PDF with readable text stream
    pdf_bytes = (
        b"%PDF-1.4\n"
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
        b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n"
        b"4 0 obj << /Length 62 >> stream\nBT /F1 12 Tf 72 720 Td (HOA fee includes pool and security.) Tj ET\nendstream\nendobj\n"
        b"5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
        b"xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000353 00000 n \n"
        b"trailer << /Size 6 /Root 1 0 R >>\nstartxref\n423\n%%EOF\n"
    )
    pdf_file = tmp_path / "hoa_rules.pdf"
    pdf_file.write_bytes(pdf_bytes)
    extracted = extract_text_from_file(pdf_file, "pdf")
    assert "HOA fee includes pool and security." in extracted

    resp = client.post(
        "/api/knowledge/upload",
        headers=admin_headers,
        data={"title": "HOA Rules PDF"},
        files={"file": ("hoa_rules.pdf", pdf_bytes, "application/pdf")},
    )
    assert resp.status_code == 201
    assert resp.json()["file_type"] == "pdf"
    assert resp.json()["status"] == "indexed"

