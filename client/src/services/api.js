
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  headers: {
    "Content-Type": "application/json"
  }
});

// Attach JWT automatically to protected API requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("sentinel_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
