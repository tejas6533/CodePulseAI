
import axiosInstance from "./axios";

export interface ArchitectureNode {
  id: string;
  label: string;
  type: string;
  layer: string;
  path: string;
}

export interface ArchitectureEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  label: string;
}

export interface ArchitectureFile {
  path: string;
  name: string;
  language: string;
  layer: string;
}

export interface ArchitectureData {
  project_name: string;
  total_files: number;
  total_connections: number;
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  layers: Record<string, number>;
  languages: Record<string, number>;
  important_files: string[];
  files: ArchitectureFile[];
  limitations: string[];
}

export interface ArchitectureResponse {
  message: string;
  repository_id: number;
  repository_name: string;
  architecture: ArchitectureData;
}

export const getProjectArchitecture = async (
  repositoryId: number
): Promise<ArchitectureResponse> => {
  const response = await axiosInstance.get<ArchitectureResponse>(
    `/analyzer/${repositoryId}/architecture/`
  );

  return response.data;
};
