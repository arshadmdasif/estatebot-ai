import re
from typing import List


def split_text_into_chunks(
    text: str,
    chunk_size: int = 750,
    chunk_overlap: int = 120,
) -> List[str]:
    """Split document text into overlapping semantic chunks along paragraph/sentence boundaries."""
    cleaned = re.sub(r"\s+\n", "\n", text).strip()
    if not cleaned:
        return []

    if len(cleaned) <= chunk_size:
        return [cleaned]

    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", cleaned) if p.strip()]
    units: List[str] = []
    for para in paragraphs:
        if len(para) <= chunk_size:
            units.append(para)
        else:
            # Break long paragraphs by sentences
            sentences = re.split(r"(?<=[.!?])\s+", para)
            for sentence in sentences:
                s = sentence.strip()
                if not s:
                    continue
                if len(s) <= chunk_size:
                    units.append(s)
                else:
                    # Fallback hard split for extra-long unbroken segments
                    for start in range(0, len(s), chunk_size - chunk_overlap):
                        units.append(s[start : start + chunk_size].strip())

    chunks: List[str] = []
    current = ""
    for unit in units:
        candidate = f"{current}\n\n{unit}".strip() if current else unit
        if len(candidate) <= chunk_size:
            current = candidate
        else:
            if current:
                chunks.append(current)
                overlap_tail = current[-chunk_overlap:].strip() if chunk_overlap > 0 else ""
                # Align overlap tail to word boundary
                if overlap_tail and " " in overlap_tail:
                    overlap_tail = overlap_tail.split(" ", 1)[1]
                current = f"{overlap_tail} {unit}".strip() if overlap_tail else unit
                if len(current) > chunk_size:
                    current = unit
            else:
                current = unit

    if current:
        chunks.append(current)

    return [c for c in chunks if c.strip()]


def estimate_tokens(text: str) -> int:
    """Approximate token count (~4 characters per token)."""
    return max(1, len(text) // 4)
