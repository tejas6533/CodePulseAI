
import api from "./axios";

export interface Repository {
  id: number;
  name: string;
  description: string | null;
  github_url: string | null;
  zip_file: string | null;
  status: "PENDING" | "ANALYZING" | "COMPLETED" | "FAILED";
  created_at: string;
  updated_at: string;
}

export interface CreateRepositoryData {
  name: string;
  description?: string;
  github_url?: string;
  zip_file?: File | null;
}

export async function getRepositories(): Promise<Repository[]> {
  const response = await api.get("/repositories/");

  // Supports normal DRF lists and paginated responses.
  if (Array.isArray(response.data)) {
    return response.data;
  }

  return response.data.results ?? [];
}

export async function createRepository(
  data: CreateRepositoryData
): Promise<Repository> {
  const formData = new FormData();

  formData.append("name", data.name.trim());
  formData.append("description", data.description || "");

  if (data.github_url?.trim()) {
    formData.append("github_url", data.github_url.trim());
  }

  // Append the actual File object, not its filename.
  if (data.zip_file instanceof File) {
    formData.append("zip_file", data.zip_file, data.zip_file.name);
  }

  const response = await api.post("/repositories/", formData, {
    headers: {
      "Content-Type": undefined,
    },
  });

  return response.data;
}

export async function deleteRepository(id: number): Promise<void> {
  await api.delete(`/repositories/${id}/`);
}

export async function extractRepository(id: number) {
  const response = await api.post(`/repositories/${id}/extract/`);

  return response.data;
}
