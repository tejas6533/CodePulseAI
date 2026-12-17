
import api from "./axios";

// Individual file analysis request
export interface CodeQualityRequest {
  code: string;
  filename: string;
}

// Individual file analysis result
export interface CodeQualityIssue {
  type: string;
  severity: "High" | "Medium" | "Low";
  line: number;
  message: string;
}

export interface CodeQualityMetrics {
  total_lines: number;
  non_empty_lines: number;
  average_line_length: number;
  function_count: number;
  class_count: number;
  long_line_count: number;
  todo_count: number;
  duplicate_line_count: number;
}

export interface CodeQualityResult {
  filename: string;
  quality_score: number;
  rating: string;
  metrics: CodeQualityMetrics;
  functions: { line: number; name: string }[];
  classes: { line: number; name: string }[];
  issues: CodeQualityIssue[];
}

// Repository analysis result
export interface RepositoryQualityResult {
  repository: string;
  repository_id: number;
  quality_score: number;
  rating: string;
  summary: {
    analyzed_files: number;
    total_lines: number;
    total_functions: number;
    total_classes: number;
    total_issues: number;
    severity_counts: {
      High: number;
      Medium: number;
      Low: number;
    };
  };
  recommendations: string[];
  files: CodeQualityResult[];
}

// Individual file analysis API
export const analyzeCodeQuality = async (
  data: CodeQualityRequest
): Promise<CodeQualityResult> => {
  const response = await api.post("/code-quality/analyze/", data);

  return response.data.result;
};

// Repository analysis API
export const analyzeRepositoryQuality = async (
  repositoryId: number
): Promise<RepositoryQualityResult> => {
  const response = await api.post("/code-quality/repository/", {
    repository_id: repositoryId,
  });

  return response.data.result;
};
