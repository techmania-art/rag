import { API_BASE } from "./api";
import { UploadResponse } from "./types";

/**
 * Calls the existing backend POST /upload-pdf endpoint
 */
export async function uploadPdf(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/upload-pdf`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const errorBody = await res.text().catch(() => "Unknown upload error");
    throw new Error(`Upload Error ${res.status}: ${errorBody}`);
  }

  return res.json();
}

export async function getKnowledgeBases() {
  try {
    const res = await fetch(`${API_BASE}/knowledge-bases`);
    if (res.ok) {
      return await res.json();
    }
    return [];
  } catch (err) {
    console.error("Failed to fetch knowledge bases:", err);
    return [];
  }
}

// Mocking analytics endpoint
export async function getAnalytics() {
  return {
    totalQueries: 1284,
    responseTimeAvg: 1.8,
    documentsIndexed: 24,
    tokenUsage: "128K",
    successRate: "94.2%",
    chartData: [
      { name: 'Mon', messages: 142 },
      { name: 'Tue', messages: 198 },
      { name: 'Wed', messages: 134 },
      { name: 'Thu', messages: 224 },
      { name: 'Fri', messages: 174 },
      { name: 'Sat', messages: 214 },
      { name: 'Sun', messages: 252 },
    ]
  };
}
