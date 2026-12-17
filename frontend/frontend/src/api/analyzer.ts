
import api from "./axios";

export interface ProjectAnalysis {
  project_name: string;
  total_files: number;
  languages: Record<string, number>;
  frameworks: string[];
  files: string[];
}

export interface AnalysisResponse {
  message: string;
  repository_id: number;
  repository_name: string;
  analysis: ProjectAnalysis;
}

export interface QualityResponse {
  message: string;
  repository_id: number;
  repository_name: string;
  quality_analysis: Record<string, unknown>;
}

export interface SecurityResponse {
  message: string;
  repository_id: number;
  repository_name: string;
  security_analysis: Record<string, unknown>;
}

export async function analyzeProject(
  repositoryId: number
): Promise<AnalysisResponse> {
  const response = await api.get<AnalysisResponse>(
    `/analyzer/${repositoryId}/analyze/`
  );

  return response.data;
}

export async function analyzeCodeQuality(
  repositoryId: number
): Promise<QualityResponse> {
  const response = await api.get<QualityResponse>(
    `/analyzer/${repositoryId}/quality/`
  );

  return response.data;
}

export async function scanProjectSecurity(
  repositoryId: number
): Promise<SecurityResponse> {
  const response = await api.get<SecurityResponse>(
    `/analyzer/${repositoryId}/security/`
  );

  return response.data;
}
