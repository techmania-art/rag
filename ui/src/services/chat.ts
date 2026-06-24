import { fetcher, API_BASE } from "./api";
import { ChatResponse, BackendStatus } from "./types";

/**
 * Calls the existing backend GET /ask endpoint
 * The backend currently doesn't support streaming, but we'll fetch the whole thing
 * and simulate streaming on the frontend for UX if needed, or just wait for the response.
 */
export async function askQuestion(question: string, topK: number = 5): Promise<ChatResponse> {
  const params = new URLSearchParams({
    question,
    top_k: topK.toString()
  });
  
  return fetcher<ChatResponse>(`/ask?${params}`);
}

export async function checkBackendStatus(): Promise<BackendStatus> {
  try {
    const res = await fetch(`${API_BASE}/`, { signal: AbortSignal.timeout(3000) });
    if (res.ok) {
      return { online: true };
    }
    return { online: false, message: `Status code ${res.status}` };
  } catch (err: any) {
    return { online: false, message: err.message || "Network Error" };
  }
}

// Mocking History endpoint
export async function getHistory() {
  return [
    { id: "1", title: "What is RAG?", date: new Date().toISOString() },
    { id: "2", title: "Summarize the quarterly report.", date: new Date(Date.now() - 86400000).toISOString() },
    { id: "3", title: "Compare the two research papers.", date: new Date(Date.now() - 86400000 * 2).toISOString() },
  ];
}
