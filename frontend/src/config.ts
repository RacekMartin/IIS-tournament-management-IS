const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (
  configuredApiBase || "http://localhost:8000/api/v1"
).replace(/\/$/, "");

export const API_ORIGIN = new URL(API_BASE_URL).origin;

export function apiUrl(path: string): string {
  return `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;
}
