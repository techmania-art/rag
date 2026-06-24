"""
generator.py
Wraps an Ollama chat model (e.g. gemma3:4b) that takes retrieved context
chunks and generates a grounded answer. Loads/pulls the model once,
same pattern as OllamaEmbedder.
"""

import subprocess
import ollama


class OllamaGenerator:
    """
    Loads/pulls a given Ollama chat model once on first use,
    then reuses it for every generate() call.
    """

    _loaded_models: set[str] = set()  # shared across instances, same pattern as OllamaEmbedder

    def __init__(self, model: str = "gemma3:4b"):
        self.model = model
        self._ensure_model_loaded()

    def _ensure_model_loaded(self):
        if self.model in OllamaGenerator._loaded_models:
            return

        print(f"Checking if '{self.model}' is installed...")
        try:
            result = subprocess.run(
                ["ollama", "list"],
                capture_output=True, text=True, check=True
            )
            installed = result.stdout
        except FileNotFoundError:
            raise RuntimeError(
                "Ollama CLI not found. Install it from https://ollama.com and run 'ollama serve' first."
            )
        except subprocess.CalledProcessError as e:
            raise RuntimeError(f"Failed to run 'ollama list': {e}")

        model_base = self.model.split(":")[0]
        if model_base not in installed:
            print(f"  ↓ Pulling '{self.model}' (not found locally)...")
            pull_result = subprocess.run(["ollama", "pull", self.model], capture_output=True, text=True)
            if pull_result.returncode != 0:
                raise RuntimeError(f"Failed to pull '{self.model}': {pull_result.stderr}")
            print(f"  ✓ '{self.model}' pulled successfully")
        else:
            print(f"  ✓ '{self.model}' already installed")

        OllamaGenerator._loaded_models.add(self.model)

        # Pulling only puts weights on disk — it does NOT load them into
        # memory. Run a tiny throwaway request now so the model is already
        # warm by the time a real user asks a question.
        self._warm_up()

    def _warm_up(self):
        print(f"  🔥 Warming up '{self.model}' (loading into memory)...")
        ollama.chat(
            model=self.model,
            messages=[{"role": "user", "content": "hi"}],
            keep_alive="30m"   # keep it resident in memory between requests
        )
        print(f"  ✓ '{self.model}' is warm and ready")

    def generate_answer(self, question: str, context_chunks: list[dict]) -> str:
        """
        Builds a grounded prompt from retrieved chunks and asks the model
        to answer using ONLY that context.
        """
        context_text = "\n\n".join(
            f"[Document: {c['metadata'].get('source_file', 'Unknown')} | Page {c['metadata'].get('page', '?')}]: {c['text']}"
            for c in context_chunks
        )

        prompt = f"""Answer the question using ONLY the context below.
If the answer isn't in the context, say "I don't have enough information to answer that."
Cite the page number(s) you used.

Context:
{context_text}

Question: {question}

Answer:"""

        response = ollama.chat(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            keep_alive="30m"   # reset the idle-unload timer on every real use too
        )
        return response["message"]["content"]