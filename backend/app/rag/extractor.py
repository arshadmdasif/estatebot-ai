import re
from pathlib import Path

from pypdf import PdfReader


def extract_text_from_file(file_path: Path, file_type: str) -> str:
    """Extract clean plain text from a PDF or TXT file."""
    normalized_type = file_type.lower().lstrip(".")
    if normalized_type == "txt":
        raw = file_path.read_bytes()
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            text = raw.decode("latin-1", errors="replace")
    elif normalized_type == "pdf":
        reader = PdfReader(str(file_path))
        pages = []
        for idx, page in enumerate(reader.pages):
            page_text = page.extract_text() or ""
            if page_text.strip():
                pages.append(f"[Page {idx + 1}]\n{page_text.strip()}")
        text = "\n\n".join(pages)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")

    cleaned = re.sub(r"\r\n?", "\n", text)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    if not cleaned:
        raise ValueError("No readable text content found in the uploaded document.")
    return cleaned
