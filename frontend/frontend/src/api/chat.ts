
import api from "./axios";

export interface ChatMessage {
  id: number;
  role: "USER" | "AI";
  message: string;
  created_at: string;
}

export interface ChatConversation {
  id: number;
  title: string;
  repository_id: number;
  created_at: string;
  updated_at: string;
  total_messages: number;
}

export interface ConversationListResponse {
  repository_id: number;
  repository_name: string;
  total: number;
  results: ChatConversation[];
}

export interface ConversationHistoryResponse {
  conversation_id: number;
  title: string;
  repository_id: number;
  repository_name: string;
  total_messages: number;
  history: ChatMessage[];
}

export interface CreateConversationResponse {
  message: string;
  id: number;
  title: string;
  repository_id: number;
  created_at: string;
}

export interface ChatResponse {
  message: string;
  conversation_id: number;
  repository_id: number;
  question: string;
  answer: string;
}

export async function getConversations(
  repositoryId: number
): Promise<ConversationListResponse> {
  const response = await api.get<ConversationListResponse>(
    `/chat/repositories/${repositoryId}/conversations/`
  );

  return response.data;
}

export async function createConversation(
  repositoryId: number
): Promise<CreateConversationResponse> {
  const response = await api.post<CreateConversationResponse>(
    `/chat/repositories/${repositoryId}/conversations/`
  );

  return response.data;
}

export async function getConversationHistory(
  conversationId: number
): Promise<ConversationHistoryResponse> {
  const response = await api.get<ConversationHistoryResponse>(
    `/chat/conversations/${conversationId}/history/`
  );

  return response.data;
}

export async function askConversationQuestion(
  conversationId: number,
  question: string
): Promise<ChatResponse> {
  const response = await api.post<ChatResponse>(
    `/chat/conversations/${conversationId}/ask/`,
    { question }
  );

  return response.data;
}

export async function deleteConversation(
  conversationId: number
): Promise<void> {
  await api.delete(`/chat/conversations/${conversationId}/`);
}
