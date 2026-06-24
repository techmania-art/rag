# Local PDF RAG Application

An end-to-end local Retrieval-Augmented Generation (RAG) system for questioning PDF documents. The application features a FastAPI backend that handles PDF ingestion, extraction, chunking, embedding, vector storage, and query generation—all powered by local models via Ollama. It is paired with a modern Next.js user interface.

## 🚀 Key Features

* **100% Local Execution**: No external API keys or cloud services required. All data stays secure on your machine.
* **Async Ingestion Pipeline**: Parallel, async PDF parsing and token-aware text chunking utilizing PyMuPDF (`fitz`) and thread pools.
* **Single-Load Models**: Warm-up mechanism in Ollama ensures that the embedding model (`bge-m3`) and LLM (`gemma3:4b`) are loaded into memory once and kept warm, avoiding reload overheads.
* **Vector Storage**: Uses ChromaDB (`chromadb`) persistent store with cosine similarity metrics for fast document segment retrieval.
* **Interactive Web Interface**: A sleek, responsive Next.js frontend built with shadcn/ui and Tailwind CSS.
* **Grounded Answering**: Systematically structures context and instructs the model to answer *only* using the provided documents, citing source page numbers.

---

## 🛠️ Tech Stack

### Backend
* **Language**: Python 3.10+
* **Framework**: FastAPI (Uvicorn server)
* **PDF Extraction**: PyMuPDF (`pymupdf`)
* **Embeddings Model**: `bge-m3` (via Ollama)
* **Database**: ChromaDB (`chromadb` persistent)
* **LLM**: `gemma3:4b` (via Ollama)

### Frontend
* **Framework**: Next.js (TypeScript, React 19)
* **Styling**: Tailwind CSS, CSS Variables
* **Components**: shadcn/ui, Radix UI

---

## 📋 Prerequisites

Ensure you have the following installed on your machine:
1. **Ollama**: Download and install it from [ollama.com](https://ollama.com).
2. **Python 3.10+**
3. **Node.js 18+ & npm**

---

## 🔧 Installation & Setup

### 1. Initialize Ollama Models
Before running the backend, make sure the Ollama service is running. Pull the required models:
```bash
ollama pull bge-m3
ollama pull gemma3:4b
```

### 2. Backend Setup
Navigate to the root directory and create a virtual environment:

```bash
# Create virtual environment
python -m venv env

# Activate it (Windows)
.\env\Scripts\activate

# Activate it (Mac/Linux)
source env/bin/activate

# Install required dependencies
pip install fastapi uvicorn pymupdf chromadb ollama
```

### 3. Frontend Setup
Navigate to the `ui/` directory and install the Node packages:
```bash
cd ui
npm install
```

---

## 🏃 Running the Application

### Start the Backend
From the root directory (with virtual environment activated):
```bash
uvicorn backend:app --reload
```
* Interactive API docs will be available at: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### Start the Frontend
From the `ui/` directory:
```bash
npm run dev
```
* Open your browser to [http://localhost:3000](http://localhost:3000) to view the user interface.

---

## 📂 Project Structure

```
├── backend.py           # FastAPI server endpoints (/upload-pdf, /ask)
├── embedder.py          # Wrapper class for OllamaEmbedder
├── generator.py         # Wrapper class for OllamaGenerator
├── main.py              # CLI test runner for extraction, embedding and querying
├── pdf_chunker.py       # Asynchronous PDF parser and text segmenter
├── vector_store.py      # ChromaDB storage, retrieval and cosine-search logic
├── pdf/                 # Storage for uploaded PDF files (ignored by Git)
├── arch_vectordb/       # Persistent database directory for ChromaDB (ignored by Git)
└── ui/                  # Next.js web application frontend
```

---

## 🔍 How it Works

1. **Upload & Save**: The `/upload-pdf` endpoint accepts file uploads, saving them in the local `./pdf` directory.
2. **Parse & Chunk**: `pdf_chunker.py` opens the PDF asynchronously, strips non-printable headers/footers, ignores Table of Contents (TOC) pages using a numerical density heuristic, and splits the content into overlapping character chunks.
3. **Embed & Index**: The `bge-m3` model converts each chunk into a high-dimensional vector. These vectors, along with page numbers and document names, are inserted into a persistent ChromaDB collection (`architecture_bge_m3`).
4. **Retrieve & Answer**: When a query is received at `/ask`, ChromaDB fetches the top $K$ most similar text segments. These segments are packed into a prompt template that forces `gemma3:4b` to answer only from the provided text, adding citation tags.
