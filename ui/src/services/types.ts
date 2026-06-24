export interface SourceDocument {
  page?: number | string;
  source_file?: string;
  score?: number;
  title?: string;
  text?: string;
}

export interface ChatResponse {
  question: string;
  answer: string;
  sources: SourceDocument[];
}

export interface UploadResponse {
  filename: string;
  saved_to: string;
  chunks_created: number;
  collection: string;
  warning?: string;
}

export interface BackendStatus {
  online: boolean;
  message?: string;
}
