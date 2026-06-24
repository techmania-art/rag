"""
main.py
Entry point: extract + chunk a PDF, embed it once with bge-m3,
store in ChromaDB, then run a test query.
"""

import asyncio

from pdf_chunker import process_pdf_async
from embedder import OllamaEmbedder
from vector_store import VectorStore

PDF_PATH = r".\pdf\Linkedin_Posts_2024_Blue.pdf"


async def main():
    # 1. Extract + chunk all pages (async, concurrent)
    chunks = await process_pdf_async(PDF_PATH, chunk_size=500, overlap=50)

    # 2. Load the embedding model ONCE — reused for every chunk and every query
    embedder = OllamaEmbedder(model="bge-m3")

    # 3. Store in ChromaDB
    store = VectorStore(embedder, chroma_path="./arch_vectordb", collection_name="architecture_bge_m3")
    store.reset_collection()
    store.get_or_create_collection()
    store.add_chunks(chunks)

    # 4. Test query — reuses the same loaded embedder, no reload
    results = store.search("how does caching work", top_k=5)
    for r in results:
        print(f"\nScore: {r['score']}  |  page {r['metadata'].get('page')}")
        print(r["text"][0:])


if __name__ == "__main__":
    asyncio.run(main())