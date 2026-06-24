"""
pdf_chunker.py
Extracts text from a PDF and splits it into overlapping, cleaned chunks.
"""

import re
import asyncio
from concurrent.futures import ThreadPoolExecutor

import pymupdf as pdf

_executor = ThreadPoolExecutor(max_workers=8)


def is_toc_page(text: str) -> bool:
    """Heuristic: a page with 3+ standalone numeric lines is likely a table of contents."""
    lines = text.split('\n')
    numeric_lines = sum(1 for line in lines if line.strip().isdigit())
    return numeric_lines >= 3


def clean_text(text: str) -> str:
    """Strip invisible unicode, blank/whitespace-only lines, and standalone page numbers."""
    text = text.replace("\u200b", "")
    text = re.sub(r'[\u200c\u200d\ufeff]', '', text)

    # Remove lines that are empty or whitespace-only
    text = re.sub(r'(?m)^[ \t]*$\n?', '', text)

    # Remove standalone page-number-only lines
    text = re.sub(r'(?m)^\s*\d+\s*$', '', text)

    # Collapse any remaining repeated blank lines/spaces
    text = re.sub(r'\n{2,}', '\n', text)
    text = re.sub(r' {2,}', ' ', text)

    return text.strip()


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50, metadata: dict | None = None) -> list[dict]:
    """Split cleaned text into overlapping chunks, snapped to word boundaries."""
    text = clean_text(text)

    chunks = []
    start = 0

    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]

        if end < len(text):
            last_space = chunk.rfind(" ")
            if last_space != -1:
                end = start + last_space
                chunk = text[start:end]

        chunk = chunk.strip()
        if len(chunk) > 50:
            chunks.append({"text": chunk, **(metadata or {})})

        start = end - overlap

    return chunks


def _process_page_sync(doc_path: str, page_number: int, chunk_size: int, overlap: int) -> list[dict]:
    """
    Runs in a worker thread: opens its own Document handle (pymupdf Documents
    aren't safe to share across threads), extracts one page, and chunks it.
    """
    docs = pdf.open(doc_path)
    try:
        text = docs.get_page_text(page_number)
    finally:
        docs.close()

    if is_toc_page(text):
        return []

    import os
    return chunk_text(
        text,
        chunk_size=chunk_size,
        overlap=overlap,
        metadata={"page": page_number + 1, "source_file": os.path.basename(doc_path)}  # Add filename here!
    )


async def process_page_async(doc_path: str, page_number: int, chunk_size: int = 500, overlap: int = 50) -> list[dict]:
    """Offloads the blocking PyMuPDF call for one page to a thread pool."""
    loop = asyncio.get_running_loop()
    return await loop.run_in_executor(
        _executor,
        _process_page_sync,
        doc_path, page_number, chunk_size, overlap
    )


async def process_pdf_async(doc_path: str, chunk_size: int = 500, overlap: int = 50) -> list[dict]:
    """Processes every page of a PDF concurrently and returns the merged list of chunks."""
    docs = pdf.open(doc_path)
    page_count = len(docs)
    docs.close()

    print(f"Processing '{doc_path}' — {page_count} pages (async, concurrent)")

    tasks = [
        process_page_async(doc_path, page_num, chunk_size, overlap)
        for page_num in range(page_count)
    ]
    results = await asyncio.gather(*tasks)

    all_chunks = [chunk for page_chunks in results for chunk in page_chunks]
    print(f"✅ Done — {len(all_chunks)} chunks extracted from {page_count} pages")
    return all_chunks