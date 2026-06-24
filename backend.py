"""
app.py
FastAPI backend: user uploads a PDF -> saved to ./pdf/ -> automatically
processed (chunked, embedded, stored in ChromaDB). A separate /ask endpoint
retrieves relevant context and generates a grounded answer with gemma3:4b.

Run with:
    uvicorn app:app --reload

Then open: http://127.0.0.1:8000/docs  (interactive UI for all endpoints)
"""

import shutil
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from pdf_chunker import process_pdf_async
from embedder import OllamaEmbedder
from vector_store import VectorStore
from generator import OllamaGenerator

app = FastAPI(title="PDF RAG Backend")

# ─────────────────────────────────────────────
# CORS — allow the frontend (any origin) to call this API
# ─────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # allow all origins (frontend dev server, file://, etc.)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────
# CONFIG
# ─────────────────────────────────────────────
PDF_FOLDER = Path("./pdf")
PDF_FOLDER.mkdir(exist_ok=True)   # create the folder if it doesn't exist yet

CHROMA_PATH = "./arch_vectordb"
COLLECTION_NAME = "architecture_bge_m3"

# ─────────────────────────────────────────────
# Load both models ONCE at server startup,
# not on every request.
# ─────────────────────────────────────────────
embedder = OllamaEmbedder(model="bge-m3")
generator = OllamaGenerator(model="gemma3:4b")

store = VectorStore(embedder, chroma_path=CHROMA_PATH, collection_name=COLLECTION_NAME)
store.get_or_create_collection()   # reuse the same collection across uploads (no reset)


@app.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):
    """
    Accepts a PDF upload, saves it to ./pdf/, then runs it through
    the chunk -> embed -> store pipeline automatically.
    """
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only .pdf files are accepted")

    # 1. Save the uploaded file to the pdf folder
    save_path = PDF_FOLDER / file.filename

    try:
        with save_path.open("wb") as f:
            shutil.copyfileobj(file.file, f)
    finally:
        file.file.close()

    print(f"📄 Saved upload: {save_path}")

    # 2. Run it through the existing async chunking pipeline
    try:
        chunks = await process_pdf_async(str(save_path), chunk_size=500, overlap=50)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to extract/chunk PDF: {e}")

    if not chunks:
        return JSONResponse(
            status_code=200,
            content={
                "filename": file.filename,
                "saved_to": str(save_path),
                "chunks_created": 0,
                "warning": "No usable text chunks were extracted (file may be scanned/image-only or all TOC pages)."
            }
        )

    # 3. Embed + store (model already loaded once at startup — no reload here)
    store.add_chunks(chunks)

    return {
        "filename": file.filename,
        "saved_to": str(save_path),
        "chunks_created": len(chunks),
        "collection": COLLECTION_NAME
    }


@app.get("/ask")
async def ask(question: str, top_k: int = 5):
    """
    Full RAG: retrieves relevant chunks for the question, then asks
    gemma3:4b to generate a grounded answer based on that context.
    """
    retrieved = store.search(question, top_k=top_k)

    if not retrieved:
        return {
            "question": question,
            "answer": "No relevant content found in the uploaded document(s).",
            "sources": []
        }

    answer = generator.generate_answer(question, retrieved)

    sources = [
        {"page": r["metadata"].get("page"), "score": r["score"], "source_file": r["metadata"].get("source_file", "Unknown Document")}
        for r in retrieved
    ]

    return {
        "question": question,
        "answer": answer,
        "sources": sources
    }


@app.get("/")
async def root():
    return {
        "message": "PDF RAG Backend is running",
        "upload_endpoint": "POST /upload-pdf (multipart/form-data, field name: file)",
        "ask_endpoint": "GET /ask?question=your+question&top_k=5  (generated answer from gemma3:4b)",
        "docs": "/docs"
    }