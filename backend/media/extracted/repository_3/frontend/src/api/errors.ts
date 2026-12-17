
import axios from "axios";

export function getApiErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (!axios.isAxiosError(error)) {
    return fallback;
  }

  const data: unknown = error.response?.data;

  if (typeof data === "object" && data !== null) {
    if ("detail" in data && typeof data.detail === "string") {
      return data.detail;
    }

    for (const value of Object.values(data)) {
      if (typeof value === "string") {
        return value;
      }

      if (Array.isArray(value)) {
        const message = value.find(
          (item): item is string => typeof item === "string"
        );

        if (message) {
          return message;
        }
      }
    }
  }

  return fallback;
}
