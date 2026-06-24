"""
embedder.py
Wraps Ollama embedding calls behind a class that ensures the model
is pulled/loaded exactly once, not on every embed_text() call.
"""

import subprocess
import ollama


class OllamaEmbedder:
    """
    Loads/pulls a given Ollama model once on first use (per model name),
    then reuses that confirmation for every subsequent embed call.
    """

    _loaded_models: set[str] = set()  # class-level cache shared across instances

    def __init__(self, model: str = "bge-m3"):
        self.model = model
        self._ensure_model_loaded()

    def _ensure_model_loaded(self):
        if self.model in OllamaEmbedder._loaded_models:
            return  # already verified/pulled this run — skip the check entirely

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

        OllamaEmbedder._loaded_models.add(self.model)

        # Pulling only puts weights on disk — it does NOT load them into
        # memory. Run a tiny throwaway embed now so the model is already
        # warm by the time real chunks/queries come in.
        self._warm_up()

    def _warm_up(self):
        print(f"  🔥 Warming up '{self.model}' (loading into memory)...")
        ollama.embeddings(model=self.model, prompt="warm up", keep_alive="30m")
        print(f"  ✓ '{self.model}' is warm and ready")

    def embed(self, text: str) -> list[float]:
        """Embed a single piece of text. Model is already confirmed loaded by __init__."""
        response = ollama.embeddings(model=self.model, prompt=text, keep_alive="30m")
        return response["embedding"]

    def embed_batch(self, texts: list[str]) -> list[list[float]]:
        """Embed a list of texts sequentially (Ollama's Python client has no native batch call)."""
        return [self.embed(t) for t in texts]