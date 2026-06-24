"""
vector_store.py
Handles storing embedded chunks in ChromaDB and querying them back.
"""

import chromadb
from embedder import OllamaEmbedder


class VectorStore:
    def __init__(self, embedder: OllamaEmbedder, chroma_path: str = "./arch_vectordb",
                 collection_name: str = "architecture_bge_m3"):
        self.embedder = embedder
        self.client = chromadb.PersistentClient(path=chroma_path)
        self.collection_name = collection_name
        self.collection = None  # set by get_or_create_collection()

    def reset_collection(self):
        try:
            self.client.delete_collection(self.collection_name)
            print(f"Cleared old collection '{self.collection_name}'")
        except Exception:
            pass

    def get_or_create_collection(self):
        self.collection = self.client.get_or_create_collection(
            name=self.collection_name,
            metadata={"hnsw:space": "cosine"}
        )
        return self.collection

    def add_chunks(self, chunks: list[dict], batch_size: int = 100, min_chars: int = 20):
        """Embeds and stores chunks. chunks = [{"text": ..., "page": ..., ...}, ...]"""
        if self.collection is None:
            self.get_or_create_collection()

        print(f"\nEmbedding {len(chunks)} chunks with '{self.embedder.model}'...")

        ids, documents, embeddings, metadatas = [], [], [], []

        import uuid
        
        for i, chunk in enumerate(chunks):
            text = chunk["text"]
            if len(text.strip()) < min_chars:
                continue

            try:
                vector = self.embedder.embed(text)
            except Exception as e:
                print(f"  [{i}] failed: {e}")
                continue

            ids.append(f"chunk_{uuid.uuid4().hex}")
            documents.append(text)
            embeddings.append(vector)

            meta = {k: v for k, v in chunk.items() if k != "text"}
            meta["embedding_model"] = self.embedder.model
            # Record origin file name if missing
            metadatas.append(meta if meta else {"embedding_model": self.embedder.model})

            if (i + 1) % 50 == 0:
                print(f"  embedded {i + 1}/{len(chunks)}")

        for start in range(0, len(ids), batch_size):
            end = start + batch_size
            self.collection.add(
                ids=ids[start:end],
                documents=documents[start:end],
                embeddings=embeddings[start:end],
                metadatas=metadatas[start:end]
            )

        print(f"\n✅ Stored {len(ids)} chunks in collection '{self.collection_name}'")

    def search(self, query: str, top_k: int = 5) -> list[dict]:
        if self.collection is None:
            self.get_or_create_collection()

        query_vector = self.embedder.embed(query)
        results = self.collection.query(query_embeddings=[query_vector], n_results=top_k)

        hits = []
        for doc, meta, dist in zip(
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0]
        ):
            hits.append({"text": doc, "metadata": meta, "score": round(1 - dist, 4)})
        return hits