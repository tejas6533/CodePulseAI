
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const isPublicAuthRequest =
    config.url?.includes("/accounts/register/") ||
    config.url?.includes("/accounts/login/") ||
    config.url?.includes("/accounts/token/");

  if (!isPublicAuthRequest) {
    const token = localStorage.getItem("access_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

export default api;
