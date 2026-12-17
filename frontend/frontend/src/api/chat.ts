
import api from "./axios";

export interface ChatMessage {
  id: number;
  role: "USER" | "AI";
  message: string;
  created_at: string;
}

export interface ChatHistoryResponse {
  repository_id: number;
  repository_name: string;
  total_messages: number;
  history: ChatMessage[];
}

export interface ChatResponse {
  message: string;
  repository_id: number;
  question: string;
  answer: string;
}

export async function getChatHistory(
  repositoryId: number
): Promise<ChatHistoryResponse> {
  const response = await api.get<ChatHistoryResponse>(
    `/chat/${repositoryId}/history/`
  );

  return response.data;
}

export async function askRepositoryQuestion(
  repositoryId: number,
  question: string
): Promise<ChatResponse> {
  const response = await api.post<ChatResponse>(
    `/chat/${repositoryId}/ask/`,
    { question }
  );

  return response.data;
}
