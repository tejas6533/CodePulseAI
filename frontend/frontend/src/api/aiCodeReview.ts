
import axiosInstance from "./axios";

export interface AICodeReviewRequest {
  filename: string;
  code: string;
}

export interface ReviewFinding {
  category: string;
  severity: string;
  line: number | string;
  description: string;
  evidence: string;
  impact: string;
  recommendation: string;
}

export interface IssueCounts {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface AICodeReviewResponse {
  model: string;
  filename: string;
  review: string;

  rating?: string;
  summary?: string;
  findings?: ReviewFinding[];
  issue_counts?: IssueCounts;
  verdict?: string;

  analysis_type?: "static" | "ai";
  structured_analysis?: boolean;

  history_id?: number;
  created_at?: string;
}

export const reviewCode = async (
  data: AICodeReviewRequest
): Promise<AICodeReviewResponse> => {
  const response = await axiosInstance.post<AICodeReviewResponse>(
    "/ai/review/",
    data
  );

  return response.data;
};
