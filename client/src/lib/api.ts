import axios from "axios";

function resolveApiUrl() {
  const configured = import.meta.env.VITE_API_URL as string | undefined;

  if (configured) {
    if (import.meta.env.PROD && configured.startsWith("http://")) {
      throw new Error("VITE_API_URL must use https:// in production");
    }
    return configured;
  }

  if (import.meta.env.PROD) {
    if (window.location.protocol !== "https:") {
      throw new Error("HTTPS is required in production");
    }
    return window.location.origin;
  }

  return "http://localhost:4000";
}

const API_URL = resolveApiUrl();

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true
});
